import math
import bleach
from fastapi import APIRouter, Depends, HTTPException, Query
from database import db
from models import ArticleIn, new_id, now_iso
from deps import require_admin_tier, get_optional_user
from utils import slugify, effective_status_filter
from audit import log_action

router = APIRouter(prefix="/api/articles", tags=["articles"])

ALLOWED_TAGS = ["p", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "strong", "em", "a", "img", "table", "thead", "tbody", "tr", "td", "th", "br", "figure", "figcaption", "span", "div", "sup", "cite"]
ALLOWED_ATTRS = {"a": ["href", "title", "target", "rel"], "img": ["src", "alt", "title"], "*": ["class"]}


def sanitize_html(html: str) -> str:
    return bleach.clean(html or "", tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS, protocols=["http", "https", "mailto"], strip=True)


@router.get("")
async def list_articles(research_area: str = "", q: str = "", page: int = Query(1, ge=1), page_size: int = Query(6, ge=1, le=48)):
    filt = {**effective_status_filter(now_iso())}
    if research_area:
        filt["research_area"] = research_area
    if q:
        filt["title"] = {"$regex": q, "$options": "i"}
    total = await db.articles.count_documents(filt)
    cursor = db.articles.find(filt, {"_id": 0}).sort([("publication_date", -1)]).skip((page - 1) * page_size).limit(page_size)
    items = [a async for a in cursor]
    return {"items": items, "total": total, "page": page, "pages": math.ceil(total / page_size) if total else 0}


@router.get("/admin-list")
async def admin_list_articles(user: dict = Depends(require_admin_tier())):
    cursor = db.articles.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(500)
    return {"items": [a async for a in cursor]}


@router.get("/{slug}")
async def get_article(slug: str, user: dict = Depends(get_optional_user)):
    article = await db.articles.find_one({"slug": slug}, {"_id": 0})
    if not article:
        article = await db.articles.find_one({"previous_slugs": slug, "status": "published"}, {"_id": 0})
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    is_admin = user and user["role"] != "user"
    if article["status"] != "published" and not is_admin:
        raise HTTPException(status_code=404, detail="Article not found")
    await db.articles.update_one({"id": article["id"]}, {"$inc": {"view_count": 1}})
    return article


@router.post("")
async def create_article(payload: ArticleIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    data["body_html"] = sanitize_html(data.get("body_html", ""))
    slug = slugify(data.get("slug") or data["title"])
    if await db.articles.find_one({"slug": slug}):
        slug = f"{slug}-{new_id()[:6]}"
    if user["role"] == "author" and data["status"] in {"published", "approved"}:
        data["status"] = "in_review"
    doc = {**data, "id": new_id(), "slug": slug, "view_count": 0, "created_at": now_iso(), "created_by": user["id"], "updated_at": now_iso()}
    await db.articles.insert_one(doc)
    await log_action(user["id"], "article_created", "article", doc["id"])
    doc.pop("_id", None)
    return doc


@router.put("/{article_id}")
async def update_article(article_id: str, payload: ArticleIn, user: dict = Depends(require_admin_tier())):
    existing = await db.articles.find_one({"id": article_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Article not found")
    data = payload.model_dump()
    data["body_html"] = sanitize_html(data.get("body_html", ""))
    slug = slugify(data.get("slug") or existing["slug"])
    slug_changed = False
    if slug != existing["slug"]:
        if await db.articles.find_one({"slug": slug, "id": {"$ne": article_id}}):
            slug = existing["slug"]
        else:
            slug_changed = True
    if user["role"] == "author" and data["status"] in {"published", "approved"}:
        data["status"] = "in_review"
    prev_slugs = list(existing.get("previous_slugs") or [])
    if slug_changed and existing["slug"] not in prev_slugs:
        prev_slugs.append(existing["slug"])
    prev_slugs = [s for s in prev_slugs if s != slug]
    await db.revisions.insert_one({"id": new_id(), "resource_type": "article", "resource_id": article_id, "snapshot": existing, "created_at": now_iso()})
    await db.articles.update_one({"id": article_id}, {"$set": {**data, "slug": slug, "previous_slugs": prev_slugs, "updated_at": now_iso()}})
    await log_action(user["id"], "article_updated", "article", article_id)
    return await db.articles.find_one({"id": article_id}, {"_id": 0})


@router.delete("/{article_id}")
async def delete_article(article_id: str, user: dict = Depends(require_admin_tier())):
    if user["role"] not in {"super_admin", "admin"}:
        raise HTTPException(status_code=403, detail="Not permitted")
    await db.articles.delete_one({"id": article_id})
    await log_action(user["id"], "article_deleted", "article", article_id)
    return {"detail": "Article deleted"}

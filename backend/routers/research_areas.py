from fastapi import APIRouter, Depends, HTTPException
from database import db
from models import ResearchAreaIn, AuthorIn, new_id, now_iso
from deps import require_admin_tier
from utils import slugify, effective_status_filter
from audit import log_action

router = APIRouter(prefix="/api", tags=["taxonomy"])


@router.get("/research-areas")
async def list_research_areas():
    areas = [a async for a in db.research_areas.find({}, {"_id": 0}).sort([("display_order", 1)])]
    for a in areas:
        a["report_count"] = await db.reports.count_documents({**effective_status_filter(now_iso()), "primary_research_area": a["slug"]})
        latest = await db.reports.find_one({**effective_status_filter(now_iso()), "primary_research_area": a["slug"]}, {"_id": 0}, sort=[("publication_date", -1)])
        a["latest_report"] = latest
    return areas


@router.get("/research-areas/{slug}")
async def get_research_area(slug: str):
    area = await db.research_areas.find_one({"slug": slug}, {"_id": 0})
    if not area:
        raise HTTPException(status_code=404, detail="Research area not found")
    return area


@router.post("/research-areas")
async def create_research_area(payload: ResearchAreaIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    slug = slugify(data.get("slug") or data["name"])
    doc = {**data, "id": new_id(), "slug": slug, "created_at": now_iso()}
    await db.research_areas.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/research-areas/{area_id}")
async def update_research_area(area_id: str, payload: ResearchAreaIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    await db.research_areas.update_one({"id": area_id}, {"$set": data})
    return await db.research_areas.find_one({"id": area_id}, {"_id": 0})


@router.get("/authors")
async def list_authors():
    return [a async for a in db.authors.find({}, {"_id": 0}).limit(200)]


@router.get("/authors/{slug}")
async def get_author(slug: str):
    author = await db.authors.find_one({"slug": slug}, {"_id": 0})
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")
    reports = [r async for r in db.reports.find({**effective_status_filter(now_iso()), "lead_author": author["name"]}, {"_id": 0})]
    articles = [a async for a in db.articles.find({**effective_status_filter(now_iso()), "author": author["name"]}, {"_id": 0})]
    return {**author, "reports": reports, "articles": articles}


@router.post("/authors")
async def create_author(payload: AuthorIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    slug = slugify(data.get("slug") or data["name"])
    doc = {**data, "id": new_id(), "slug": slug, "created_at": now_iso()}
    await db.authors.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/authors/{author_id}")
async def update_author(author_id: str, payload: AuthorIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    await db.authors.update_one({"id": author_id}, {"$set": data})
    return await db.authors.find_one({"id": author_id}, {"_id": 0})

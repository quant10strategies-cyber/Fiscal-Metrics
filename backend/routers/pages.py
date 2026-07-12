from fastapi import APIRouter, Depends, HTTPException
from database import db
from models import PageIn, new_id, now_iso
from deps import require_admin_tier
from utils import slugify

router = APIRouter(prefix="/api/pages", tags=["pages"])

DEFAULT_LEGAL_SLUGS = [
    "editorial-standards", "research-independence-policy", "corrections-policy", "research-methodology",
    "source-and-citation-policy", "terms-of-use", "privacy-policy", "cookie-policy",
    "refund-and-cancellation-policy", "report-licensing-terms", "disclaimer", "accessibility-statement",
    "contact-and-grievance-information", "about", "methodology", "enterprise-research",
]


@router.get("")
async def list_pages(user: dict = Depends(require_admin_tier())):
    return [p async for p in db.pages.find({}, {"_id": 0}).limit(200)]


@router.get("/{slug}")
async def get_page(slug: str):
    page = await db.pages.find_one({"slug": slug}, {"_id": 0})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page


@router.post("")
async def create_page(payload: PageIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    slug = slugify(data.get("slug") or data["title"])
    doc = {**data, "id": new_id(), "slug": slug, "created_at": now_iso(), "updated_at": now_iso()}
    await db.pages.update_one({"slug": slug}, {"$set": doc}, upsert=True)
    doc.pop("_id", None)
    return doc


@router.put("/{page_id}")
async def update_page(page_id: str, payload: PageIn, user: dict = Depends(require_admin_tier())):
    data = payload.model_dump()
    await db.pages.update_one({"id": page_id}, {"$set": {**data, "updated_at": now_iso()}})
    return await db.pages.find_one({"id": page_id}, {"_id": 0})

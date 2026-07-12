import math
from fastapi import APIRouter, Query
from database import db
from models import now_iso
from utils import effective_status_filter

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
async def global_search(q: str = Query(default="", max_length=200), page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=30)):
    q = q.strip()
    if not q:
        return {"items": [], "total": 0, "empty": True}

    regex = {"$regex": q, "$options": "i"}
    report_filt = {**effective_status_filter(now_iso()), "$or": [{"title": regex}, {"short_excerpt": regex}, {"tags": regex}, {"lead_author": regex}]}
    article_filt = {**effective_status_filter(now_iso()), "$or": [{"title": regex}, {"excerpt": regex}, {"tags": regex}]}

    reports = [r async for r in db.reports.find(report_filt, {"_id": 0}).limit(50)]
    articles = [a async for a in db.articles.find(article_filt, {"_id": 0}).limit(50)]
    areas = [a async for a in db.research_areas.find({"name": regex}, {"_id": 0}).limit(10)]
    authors = [a async for a in db.authors.find({"name": regex}, {"_id": 0}).limit(10)]

    results = []
    for r in reports:
        results.append({"type": "report", "title": r["title"], "slug": r["slug"], "access_type": r.get("access_type"), "publication_date": r.get("publication_date")})
    for a in articles:
        results.append({"type": "insight", "title": a["title"], "slug": a["slug"], "access_type": "free", "publication_date": a.get("publication_date")})
    for a in areas:
        results.append({"type": "research_area", "title": a["name"], "slug": a["slug"]})
    for a in authors:
        results.append({"type": "author", "title": a["name"], "slug": a["slug"]})

    total = len(results)
    start = (page - 1) * page_size
    paged = results[start:start + page_size]
    return {"items": paged, "total": total, "pages": math.ceil(total / page_size) if total else 0, "empty": total == 0}

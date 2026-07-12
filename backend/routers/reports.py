import math
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from database import db
from models import ReportIn, new_id, now_iso
from deps import get_current_user, require_admin_tier, get_optional_user
from utils import slugify, effective_status_filter
from audit import log_action

router = APIRouter(prefix="/api/reports", tags=["reports"])

PUBLIC_PROJECTION = {"_id": 0}


def public_report_view(r: dict) -> dict:
    r = {**r}
    r.pop("full_pdf", None)
    return r


@router.get("")
async def list_reports(
    q: str = "",
    research_area: str = "",
    year: str = "",
    access_type: str = "",
    author: str = "",
    sort: str = "newest",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=48),
):
    filt = {**effective_status_filter(now_iso()), "hide_from_archive": {"$ne": True}}
    if q:
        filt["$text"] = {"$search": q}
    if research_area:
        filt["primary_research_area"] = research_area
    if year and year.isdigit():
        filt["report_year"] = int(year)
    if access_type:
        filt["access_type"] = access_type
    if author:
        filt["lead_author"] = author

    sort_map = {
        "newest": [("publication_date", -1)],
        "oldest": [("publication_date", 1)],
        "featured": [("featured", -1), ("display_order", 1)],
        "price": [("regular_price", 1)],
        "relevance": [("publication_date", -1)],
    }
    total = await db.reports.count_documents(filt)
    cursor = db.reports.find(filt, PUBLIC_PROJECTION).sort(sort_map.get(sort, sort_map["newest"])).skip((page - 1) * page_size).limit(page_size)
    items = [public_report_view(r) async for r in cursor]
    return {"items": items, "total": total, "page": page, "page_size": page_size, "pages": math.ceil(total / page_size) if total else 0}


@router.get("/admin-list")
async def admin_list_reports(page: int = 1, page_size: int = 20, status: str = "", user: dict = Depends(require_admin_tier())):
    filt = {}
    if status:
        filt["status"] = status
    total = await db.reports.count_documents(filt)
    cursor = db.reports.find(filt, PUBLIC_PROJECTION).sort([("created_at", -1)]).skip((page - 1) * page_size).limit(page_size)
    items = [r async for r in cursor]
    return {"items": items, "total": total}


@router.get("/featured")
async def get_featured():
    settings = await db.site_settings.find_one({"id": "singleton"}, {"_id": 0}) or {}
    slug = settings.get("featured_report_slug")
    report = None
    if slug:
        report = await db.reports.find_one({"slug": slug}, PUBLIC_PROJECTION)
    if not report:
        report = await db.reports.find_one({**effective_status_filter(now_iso()), "featured": True}, PUBLIC_PROJECTION, sort=[("publication_date", -1)])
    return public_report_view(report) if report else None


@router.get("/{slug}")
async def get_report(slug: str, user: dict = Depends(get_optional_user)):
    report = await db.reports.find_one({"slug": slug}, PUBLIC_PROJECTION)
    if not report:
        report = await db.reports.find_one({"previous_slugs": slug, "status": "published"}, PUBLIC_PROJECTION)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    is_admin = user and (user["role"] in {"super_admin", "admin", "editor", "reviewer", "author"})
    if report["status"] != "published" and not is_admin:
        if not (report["status"] == "scheduled" and report.get("scheduled_publish_at", "") <= now_iso()):
            raise HTTPException(status_code=404, detail="Report not found")
    await db.reports.update_one({"id": report["id"]}, {"$inc": {"view_count": 1}})
    return public_report_view(report)


@router.post("")
async def create_report(payload: ReportIn, user: dict = Depends(require_admin_tier())):
    if user["role"] not in {"super_admin", "admin", "editor", "author"}:
        raise HTTPException(status_code=403, detail="Not permitted to create reports")
    data = payload.model_dump()
    slug = slugify(data.get("slug") or data["title"])
    existing = await db.reports.find_one({"slug": slug})
    if existing:
        slug = f"{slug}-{new_id()[:6]}"
    if user["role"] == "author" and data["status"] in {"published", "approved"}:
        data["status"] = "in_review"
    doc = {
        **data, "id": new_id(), "slug": slug, "view_count": 0, "download_count": 0, "purchase_count": 0,
        "created_at": now_iso(), "created_by": user["id"], "updated_at": now_iso(),
    }
    await db.reports.insert_one(doc)
    await log_action(user["id"], "report_created", "report", doc["id"])
    doc.pop("_id", None)
    return doc


@router.put("/{report_id}")
async def update_report(report_id: str, payload: ReportIn, user: dict = Depends(require_admin_tier())):
    existing = await db.reports.find_one({"id": report_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Report not found")
    if user["role"] == "author" and existing.get("created_by") != user["id"]:
        raise HTTPException(status_code=403, detail="You may only edit your own reports")
    if user["role"] in {"author", "reviewer"} and payload.regular_price != existing.get("regular_price"):
        raise HTTPException(status_code=403, detail="Not permitted to change report price")
    data = payload.model_dump()
    slug = slugify(data.get("slug") or existing["slug"])
    slug_changed = False
    if slug != existing["slug"]:
        clash = await db.reports.find_one({"slug": slug, "id": {"$ne": report_id}})
        if clash:
            slug = existing["slug"]
        else:
            slug_changed = True
    if user["role"] == "author" and data["status"] in {"published", "approved"}:
        data["status"] = "in_review"

    await db.revisions.insert_one({"id": new_id(), "resource_type": "report", "resource_id": report_id, "snapshot": existing, "created_at": now_iso(), "created_by": user["id"]})

    price_changed = data.get("regular_price") != existing.get("regular_price")
    pdf_changed = data.get("full_pdf") != existing.get("full_pdf")

    prev_slugs = list(existing.get("previous_slugs") or [])
    if slug_changed and existing["slug"] not in prev_slugs:
        prev_slugs.append(existing["slug"])
    prev_slugs = [s for s in prev_slugs if s != slug]

    update_doc = {**data, "slug": slug, "previous_slugs": prev_slugs, "updated_at": now_iso()}
    await db.reports.update_one({"id": report_id}, {"$set": update_doc})
    await log_action(user["id"], "report_updated", "report", report_id)
    if price_changed:
        await log_action(user["id"], "report_price_changed", "report", report_id, {"old": existing.get("regular_price"), "new": data.get("regular_price")})
    if pdf_changed:
        await log_action(user["id"], "report_pdf_replaced", "report", report_id)
    updated = await db.reports.find_one({"id": report_id}, {"_id": 0})
    return updated


@router.post("/{report_id}/duplicate")
async def duplicate_report(report_id: str, user: dict = Depends(require_admin_tier())):
    existing = await db.reports.find_one({"id": report_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Report not found")
    new_doc = {**existing, "id": new_id(), "title": f"{existing['title']} (Copy)", "slug": f"{existing['slug']}-copy-{new_id()[:6]}", "status": "draft", "created_at": now_iso(), "updated_at": now_iso(), "created_by": user["id"]}
    await db.reports.insert_one(new_doc)
    new_doc.pop("_id", None)
    return new_doc


@router.delete("/{report_id}")
async def delete_report(report_id: str, user: dict = Depends(require_admin_tier())):
    if user["role"] not in {"super_admin", "admin"}:
        raise HTTPException(status_code=403, detail="Not permitted to delete reports")
    await db.reports.delete_one({"id": report_id})
    await log_action(user["id"], "report_deleted", "report", report_id)
    return {"detail": "Report deleted"}

from fastapi import APIRouter, Depends, HTTPException, Body
from database import db
from deps import get_current_user
from models import now_iso

router = APIRouter(prefix="/api/account", tags=["account"])


@router.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    return {k: v for k, v in user.items() if k not in ("password_hash", "mfa_secret", "mfa_recovery_codes")}


@router.put("/profile")
async def update_profile(payload: dict = Body(...), user: dict = Depends(get_current_user)):
    allowed = {"name", "gstin", "billing_profile", "newsletter_opt_in"}
    data = {k: v for k, v in payload.items() if k in allowed}
    if not data:
        raise HTTPException(status_code=400, detail="No valid fields to update")
    await db.users.update_one({"id": user["id"]}, {"$set": data})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0, "mfa_secret": 0, "mfa_recovery_codes": 0})
    return updated


@router.get("/downloads")
async def my_downloads(user: dict = Depends(get_current_user)):
    return [d async for d in db.downloads.find({"user_id": user["id"]}, {"_id": 0}).sort([("created_at", -1)])]


@router.get("/library")
async def my_library(user: dict = Depends(get_current_user)):
    entitlements = [e async for e in db.entitlements.find({"user_id": user["id"], "status": "active"}, {"_id": 0})]
    report_ids = [e["report_id"] for e in entitlements]
    reports = [r async for r in db.reports.find({"id": {"$in": report_ids}}, {"_id": 0})]
    free_downloaded_ids = set()
    async for d in db.downloads.find({"user_id": user["id"]}, {"_id": 0}):
        free_downloaded_ids.add(d["report_id"])
    free_reports = [r async for r in db.reports.find({"id": {"$in": list(free_downloaded_ids - set(report_ids))}, "access_type": "free"}, {"_id": 0})]
    return {"purchased": reports, "free": free_reports}


@router.get("/saved-reports")
async def saved_reports(user: dict = Depends(get_current_user)):
    saved = await db.saved_reports.find_one({"user_id": user["id"]}, {"_id": 0}) or {"report_ids": []}
    reports = [r async for r in db.reports.find({"id": {"$in": saved["report_ids"]}}, {"_id": 0})]
    return reports


@router.post("/saved-reports/{report_id}")
async def toggle_saved_report(report_id: str, user: dict = Depends(get_current_user)):
    doc = await db.saved_reports.find_one({"user_id": user["id"]})
    ids = set(doc["report_ids"]) if doc else set()
    if report_id in ids:
        ids.remove(report_id)
        saved = False
    else:
        ids.add(report_id)
        saved = True
    await db.saved_reports.update_one({"user_id": user["id"]}, {"$set": {"report_ids": list(ids)}}, upsert=True)
    return {"saved": saved}

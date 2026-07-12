from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException
from database import db
from models import UpdateUserRoleIn, SiteSettingsIn, ROLES, now_iso
from deps import require_admin_tier, require_roles
from audit import log_action

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/dashboard")
async def dashboard(days: int = 30, user: dict = Depends(require_admin_tier())):
    since = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    total_reports = await db.reports.count_documents({})
    draft_reports = await db.reports.count_documents({"status": "draft"})
    published_reports = await db.reports.count_documents({"status": "published"})
    published_insights = await db.articles.count_documents({"status": "published"})
    free_downloads = await db.downloads.count_documents({"created_at": {"$gte": since}})
    premium_orders = await db.orders.find({"status": {"$in": ["captured", "paid"]}, "created_at": {"$gte": since}}, {"_id": 0}).to_list(1000)
    revenue = sum(o["amount"] for o in premium_orders) / 100
    pending_payments = await db.orders.count_documents({"status": {"$in": ["created", "attempted", "pending"]}})
    failed_payments = await db.orders.count_documents({"status": "failed"})
    recent_orders = [o async for o in db.orders.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(10)]
    most_viewed = [r async for r in db.reports.find({}, {"_id": 0, "title": 1, "slug": 1, "view_count": 1}).sort([("view_count", -1)]).limit(5)]
    most_downloaded = [r async for r in db.reports.find({}, {"_id": 0, "title": 1, "slug": 1, "download_count": 1}).sort([("download_count", -1)]).limit(5)]
    newsletter_count = await db.newsletter_subscribers.count_documents({})
    enterprise_count = await db.enterprise_enquiries.count_documents({})
    recent_activity = [a async for a in db.audit_logs.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(15)]

    return {
        "total_reports": total_reports, "draft_reports": draft_reports, "published_reports": published_reports,
        "published_insights": published_insights, "free_downloads": free_downloads, "premium_downloads": len(premium_orders),
        "revenue": revenue, "pending_payments": pending_payments, "failed_payments": failed_payments,
        "recent_orders": recent_orders, "most_viewed_reports": most_viewed, "most_downloaded_reports": most_downloaded,
        "newsletter_subscribers": newsletter_count, "enterprise_enquiries": enterprise_count, "recent_activity": recent_activity,
    }


@router.get("/users")
async def list_users(user: dict = Depends(require_roles("super_admin", "admin"))):
    users = [u async for u in db.users.find({}, {"_id": 0, "password_hash": 0, "mfa_secret": 0, "mfa_recovery_codes": 0}).limit(500)]
    return users


@router.put("/users/{user_id}/role")
async def update_role(user_id: str, payload: UpdateUserRoleIn, user: dict = Depends(require_roles("super_admin"))):
    if payload.role not in ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    await db.users.update_one({"id": user_id}, {"$set": {"role": payload.role}})
    await log_action(user["id"], "role_changed", "user", user_id, {"new_role": payload.role})
    return {"detail": "Role updated"}


@router.put("/users/{user_id}/status")
async def update_status(user_id: str, is_active: bool, user: dict = Depends(require_roles("super_admin", "admin"))):
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": is_active}})
    await log_action(user["id"], "user_status_changed", "user", user_id, {"is_active": is_active})
    return {"detail": "Status updated"}


@router.get("/orders")
async def list_orders(user: dict = Depends(require_roles("super_admin", "admin", "finance_manager"))):
    return [o async for o in db.orders.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(200)]


@router.get("/entitlements")
async def list_entitlements(user: dict = Depends(require_roles("super_admin", "admin", "finance_manager", "support_manager"))):
    return [e async for e in db.entitlements.find({}, {"_id": 0}).sort([("granted_at", -1)]).limit(200)]


@router.get("/newsletter-subscribers")
async def list_subscribers(user: dict = Depends(require_admin_tier())):
    return [s async for s in db.newsletter_subscribers.find({}, {"_id": 0}).sort([("subscribed_at", -1)]).limit(500)]


@router.get("/contact-enquiries")
async def list_contact_enquiries(user: dict = Depends(require_admin_tier())):
    return [c async for c in db.contact_enquiries.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(500)]


@router.get("/enterprise-enquiries")
async def list_enterprise_enquiries(user: dict = Depends(require_admin_tier())):
    return [e async for e in db.enterprise_enquiries.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(500)]


@router.get("/audit-logs")
async def list_audit_logs(user: dict = Depends(require_roles("super_admin", "admin"))):
    return [a async for a in db.audit_logs.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(300)]


@router.get("/settings")
async def get_settings(user: dict = Depends(require_admin_tier())):
    settings = await db.site_settings.find_one({"id": "singleton"}, {"_id": 0, "id": 0})
    return settings or {}


@router.put("/settings")
async def update_settings(payload: SiteSettingsIn, user: dict = Depends(require_roles("super_admin", "admin"))):
    data = {k: v for k, v in payload.model_dump().items() if v is not None}
    await db.site_settings.update_one({"id": "singleton"}, {"$set": data}, upsert=True)
    await log_action(user["id"], "settings_updated", "site_settings", "singleton", {"fields": list(data.keys())})
    return await db.site_settings.find_one({"id": "singleton"}, {"_id": 0, "id": 0})

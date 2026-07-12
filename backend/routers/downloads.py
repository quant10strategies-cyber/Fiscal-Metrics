from pathlib import Path
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Body
from fastapi.responses import FileResponse
from database import db
from models import new_id, now_iso
from deps import get_current_user, get_optional_user
from email_service import send_free_report_email
from rate_limit import limiter
from fastapi import Request

router = APIRouter(tags=["downloads"])

IMAGE_DIR = Path(__file__).parent.parent / "uploads" / "images"
PDF_DIR = Path(__file__).parent.parent / "uploads" / "pdfs"


async def has_active_entitlement(user_id: str, report_id: str) -> bool:
    ent = await db.entitlements.find_one({"user_id": user_id, "report_id": report_id, "status": "active"})
    return ent is not None


@router.post("/api/reports/{slug}/download-link")
@limiter.limit("30/hour")
async def get_download_link(request: Request, slug: str, body: dict = Body(default={}), user: dict = Depends(get_optional_user)):
    report = await db.reports.find_one({"slug": slug})
    if not report or report["status"] != "published":
        raise HTTPException(status_code=404, detail="Report not found")

    file_type = body.get("type", "full")
    media_field = "sample_pdf" if file_type == "sample" else "full_pdf"
    media_id = report.get(media_field)
    if not media_id:
        raise HTTPException(status_code=404, detail="Requested file is not available for this report")

    access_type = report.get("access_type", "free")

    if file_type == "sample":
        pass
    elif access_type == "free":
        mode = report.get("free_download_mode", "direct")
        if mode == "account_required" and not user:
            raise HTTPException(status_code=401, detail="Sign in required to download this report")
        if mode == "email_gated" and not user:
            email = body.get("email", "").strip().lower()
            if not email or "@" not in email:
                raise HTTPException(status_code=400, detail="A valid email address is required")
            await db.newsletter_subscribers.update_one({"email": email}, {"$set": {"email": email, "source": "free_report_gate", "captured_at": now_iso()}}, upsert=True)
            await send_free_report_email(email, report["title"])
    elif access_type == "premium":
        if not user:
            raise HTTPException(status_code=401, detail="Sign in required to download this report")
        if not await has_active_entitlement(user["id"], report["id"]):
            raise HTTPException(status_code=403, detail="You do not have access to this report. Please purchase it first.")
    elif access_type == "members":
        raise HTTPException(status_code=501, detail="Membership access is not yet activated for this report")
    elif access_type == "enterprise":
        raise HTTPException(status_code=403, detail="This report requires Enterprise Access. Please submit an enquiry.")

    from security_utils import create_signed_download_token
    user_id = user["id"] if user else "anon"
    token = create_signed_download_token(media_id, user_id, report["id"], ttl_seconds=300)

    await db.downloads.insert_one({
        "id": new_id(), "user_id": user_id, "report_id": report["id"], "report_title": report["title"],
        "file_type": file_type, "ip": request.client.host if request.client else "", "created_at": now_iso(),
    })
    if file_type != "sample":
        await db.reports.update_one({"id": report["id"]}, {"$inc": {"download_count": 1}})

    return {"download_url": f"/api/downloads/signed/{token}"}


@router.get("/api/downloads/signed/{token}")
@limiter.limit("60/hour")
async def download_signed_file(request: Request, token: str):
    from security_utils import verify_signed_download_token
    try:
        payload = verify_signed_download_token(token)
    except ValueError as e:
        raise HTTPException(status_code=403, detail="This download link is invalid or has expired")

    report = await db.reports.find_one({"id": payload["report_id"]})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if report.get("access_type") == "premium" and payload["media_id"] not in (report.get("sample_pdf"), report.get("full_pdf")):
        raise HTTPException(status_code=403, detail="Invalid file reference")

    if report.get("access_type") == "premium" and payload["media_id"] == report.get("full_pdf"):
        if payload["user_id"] == "anon" or not await has_active_entitlement(payload["user_id"], report["id"]):
            raise HTTPException(status_code=403, detail="Access denied")

    media = await db.media.find_one({"id": payload["media_id"]})
    if not media:
        raise HTTPException(status_code=404, detail="File not found")
    directory = IMAGE_DIR if media["kind"] == "image" else PDF_DIR
    path = directory / media["filename"]
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on server")
    return FileResponse(path, filename=media.get("original_name", media["filename"]), media_type="application/pdf", headers={"X-Robots-Tag": "noindex, nofollow"})

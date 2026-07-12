import os
import uuid
import io
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from PIL import Image
from database import db
from models import new_id, now_iso
from deps import require_admin_tier
from audit import log_action

router = APIRouter(prefix="/api/media", tags=["media"])

UPLOAD_ROOT = Path(__file__).parent.parent / "uploads"
IMAGE_DIR = UPLOAD_ROOT / "images"
PDF_DIR = UPLOAD_ROOT / "pdfs"
IMAGE_DIR.mkdir(parents=True, exist_ok=True)
PDF_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_PDF_EXT = {".pdf"}
MAX_IMAGE_SIZE = 8 * 1024 * 1024
MAX_PDF_SIZE = 40 * 1024 * 1024


def safe_ext(filename: str) -> str:
    name = filename.lower()
    parts = name.split(".")
    if len(parts) < 2:
        return ""
    ext = "." + parts[-1]
    # reject double extensions like file.php.jpg by checking any prior segment is a known dangerous ext
    dangerous = {"php", "exe", "sh", "js", "html", "svg", "py", "bat", "cmd", "jar"}
    if any(seg in dangerous for seg in parts[:-1]):
        return ""
    return ext


@router.post("/upload")
async def upload_media(
    file: UploadFile = File(...),
    alt_text: str = Form(""),
    caption: str = Form(""),
    credit: str = Form(""),
    protected: bool = Form(False),
    user: dict = Depends(require_admin_tier()),
):
    ext = safe_ext(file.filename or "")
    content = await file.read()

    if ext in ALLOWED_IMAGE_EXT:
        if len(content) > MAX_IMAGE_SIZE:
            raise HTTPException(status_code=400, detail="Image exceeds maximum size of 8MB")
        try:
            img = Image.open(io.BytesIO(content))
            img.verify()
            img2 = Image.open(io.BytesIO(content))
            width, height = img2.size
            if width > 8000 or height > 8000:
                raise HTTPException(status_code=400, detail="Image dimensions too large")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=400, detail="File is not a valid image")
        stored_name = f"{uuid.uuid4().hex}{ext}"
        path = IMAGE_DIR / stored_name
        with open(path, "wb") as f:
            f.write(content)
        kind = "image"
    elif ext in ALLOWED_PDF_EXT:
        if len(content) > MAX_PDF_SIZE:
            raise HTTPException(status_code=400, detail="PDF exceeds maximum size of 40MB")
        if not content[:5] == b"%PDF-":
            raise HTTPException(status_code=400, detail="File is not a valid PDF")
        stored_name = f"{uuid.uuid4().hex}{ext}"
        path = PDF_DIR / stored_name
        with open(path, "wb") as f:
            f.write(content)
        kind = "pdf"
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type. Allowed: JPG, JPEG, PNG, WebP, PDF")

    doc = {
        "id": new_id(),
        "filename": stored_name,
        "original_name": file.filename,
        "kind": kind,
        "size_bytes": len(content),
        "alt_text": alt_text,
        "caption": caption,
        "credit": credit,
        "protected": protected,
        "uploaded_by": user["id"],
        "uploaded_at": now_iso(),
    }
    await db.media.insert_one(doc)
    await log_action(user["id"], "media_uploaded", "media", doc["id"], {"kind": kind, "protected": protected})
    doc.pop("_id", None)
    doc["url"] = f"/api/media/file/{doc['id']}"
    return doc


@router.get("/file/{media_id}")
async def get_file(media_id: str):
    doc = await db.media.find_one({"id": media_id})
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")
    if doc.get("protected"):
        raise HTTPException(status_code=403, detail="This file is protected. Use the secure download flow.")
    directory = IMAGE_DIR if doc["kind"] == "image" else PDF_DIR
    path = directory / doc["filename"]
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(path)


@router.get("")
async def list_media(user: dict = Depends(require_admin_tier())):
    items = [m async for m in db.media.find({}, {"_id": 0}).sort([("uploaded_at", -1)]).limit(300)]
    for m in items:
        m["url"] = f"/api/media/file/{m['id']}"
    return items

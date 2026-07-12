from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from database import db
from deps import get_current_user, require_roles

router = APIRouter(tags=["invoices"])

PDF_DIR = Path(__file__).parent.parent / "uploads" / "pdfs"


@router.get("/api/account/invoices")
async def my_invoices(user: dict = Depends(get_current_user)):
    return [i async for i in db.invoices.find({"user_id": user["id"]}, {"_id": 0}).sort([("created_at", -1)])]


@router.get("/api/account/invoices/{invoice_id}/download")
async def download_my_invoice(invoice_id: str, user: dict = Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": invoice_id})
    if not invoice or invoice["user_id"] != user["id"]:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return await _serve_invoice(invoice)


@router.get("/api/admin/invoices")
async def admin_list_invoices(user: dict = Depends(require_roles("super_admin", "admin", "finance_manager"))):
    return [i async for i in db.invoices.find({}, {"_id": 0}).sort([("created_at", -1)]).limit(500)]


@router.get("/api/admin/invoices/{invoice_id}/download")
async def admin_download_invoice(invoice_id: str, user: dict = Depends(require_roles("super_admin", "admin", "finance_manager"))):
    invoice = await db.invoices.find_one({"id": invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return await _serve_invoice(invoice)


async def _serve_invoice(invoice: dict):
    media = await db.media.find_one({"id": invoice["pdf_media_id"]})
    if not media:
        raise HTTPException(status_code=404, detail="Invoice file not found")
    path = PDF_DIR / media["filename"]
    if not path.exists():
        raise HTTPException(status_code=404, detail="Invoice file not found on server")
    filename = f"Invoice-{invoice['invoice_number'].replace('/', '-')}.pdf"
    return FileResponse(path, filename=filename, media_type="application/pdf", headers={"X-Robots-Tag": "noindex, nofollow"})

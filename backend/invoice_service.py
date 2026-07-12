import io
from datetime import datetime, timezone
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_RIGHT

from database import db
from models import new_id, now_iso
from email_service import send_invoice_email

PDF_DIR = Path(__file__).parent / "uploads" / "pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)

INK = colors.HexColor("#111111")
ACCENT = colors.HexColor("#C8102E")
GREY = colors.HexColor("#666666")
BORDER = colors.HexColor("#E5E5E3")


async def next_invoice_number() -> str:
    now = datetime.now(timezone.utc)
    fy_start = now.year if now.month >= 4 else now.year - 1
    fy_label = f"{fy_start}-{str(fy_start + 1)[2:]}"
    counter_id = f"fy-{fy_start}"
    doc = await db.invoice_counters.find_one_and_update(
        {"id": counter_id},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,
    )
    seq = doc.get("seq", 1) if doc else 1
    return f"FM/{fy_label}/{seq:05d}"


def _render_pdf(invoice: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=25 * mm, bottomMargin=20 * mm, leftMargin=20 * mm, rightMargin=20 * mm)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("title", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=18, textColor=INK, spaceAfter=2)
    small = ParagraphStyle("small", parent=styles["Normal"], fontSize=9, textColor=GREY, leading=13)
    label = ParagraphStyle("label", parent=styles["Normal"], fontSize=8, textColor=ACCENT, leading=11)
    right = ParagraphStyle("right", parent=small, alignment=TA_RIGHT)

    elements = []
    elements.append(Paragraph(f"<b>{invoice['seller_name']}</b>", title_style))
    elements.append(Paragraph("TAX INVOICE", label))
    elements.append(Spacer(1, 10))

    seller_lines = f"{invoice.get('seller_address') or 'Address not configured'}<br/>GSTIN: {invoice.get('seller_gstin') or 'Not configured'}<br/>State: {invoice.get('seller_state') or '—'}"
    meta_lines = f"Invoice No: <b>{invoice['invoice_number']}</b><br/>Invoice Date: {invoice['invoice_date'][:10]}<br/>Order Ref: {invoice['order_id'][:12]}"
    header_table = Table([[Paragraph(seller_lines, small), Paragraph(meta_lines, right)]], colWidths=[280, 200])
    header_table.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    elements.append(header_table)
    elements.append(Spacer(1, 16))

    buyer_lines = (
        f"<b>Billed To</b><br/>{invoice['buyer_name']}<br/>{invoice['buyer_email']}<br/>"
        f"{invoice.get('buyer_address') or ''}<br/>State: {invoice.get('buyer_state') or 'Not provided'}<br/>"
        f"GSTIN: {invoice.get('buyer_gstin') or 'Not provided'}"
    )
    elements.append(Paragraph(buyer_lines, small))
    elements.append(Spacer(1, 16))

    tax_rows = [["Description", "HSN/SAC", "Taxable Value"]]
    if invoice["tax_type"] == "IGST":
        tax_rows[0] += [f"IGST ({invoice['gst_rate']}%)"]
    else:
        tax_rows[0] += [f"CGST ({invoice['gst_rate'] / 2:.1f}%)", f"SGST ({invoice['gst_rate'] / 2:.1f}%)"]
    tax_rows[0] += ["Total"]

    row = [invoice["report_title"], invoice["hsn_sac_code"], f"₹{invoice['taxable_amount']:.2f}"]
    if invoice["tax_type"] == "IGST":
        row += [f"₹{invoice['igst_amount']:.2f}"]
    else:
        row += [f"₹{invoice['cgst_amount']:.2f}", f"₹{invoice['sgst_amount']:.2f}"]
    row += [f"₹{invoice['total_amount']:.2f}"]
    tax_rows.append(row)

    col_widths = [170, 60, 80, 80, 80] if invoice["tax_type"] == "IGST" else [140, 55, 75, 65, 65, 80]
    invoice_table = Table(tax_rows, colWidths=col_widths[:len(tax_rows[0])])
    invoice_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INK),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(invoice_table)
    elements.append(Spacer(1, 6))
    elements.append(Paragraph(f"<b>Place of Supply:</b> {invoice.get('buyer_state') or 'Not provided'}", small))
    elements.append(Spacer(1, 20))
    elements.append(Paragraph(
        "This is a system-generated invoice for a digital research report licence and does not require a physical signature. "
        "For queries relating to this invoice, contact the address above.",
        small,
    ))

    doc.build(elements)
    return buf.getvalue()


async def create_and_send_invoice(order: dict, buyer_email: str, buyer_name: str) -> dict:
    existing = await db.invoices.find_one({"order_id": order["id"]})
    if existing:
        return existing

    settings = await db.site_settings.find_one({"id": "singleton"}) or {}
    gst_rate = float(settings.get("gst_rate") or 18)
    seller_state = (settings.get("seller_state") or "").strip().lower()
    buyer_state = (order.get("billing_state") or "").strip().lower()
    tax_type = "CGST_SGST" if (not buyer_state or buyer_state == seller_state) else "IGST"

    total_amount = order["amount"] / 100
    taxable_amount = round(total_amount / (1 + gst_rate / 100), 2)
    tax_amount = round(total_amount - taxable_amount, 2)

    invoice = {
        "id": new_id(),
        "invoice_number": await next_invoice_number(),
        "invoice_date": now_iso(),
        "order_id": order["id"],
        "user_id": order["user_id"],
        "report_title": order["report_title"],
        "hsn_sac_code": "998439",
        "seller_name": settings.get("legal_entity_name") or "Quant10 Fiscal Strategies Private Limited",
        "seller_address": settings.get("seller_address") or "",
        "seller_gstin": settings.get("seller_gstin") or "",
        "seller_state": settings.get("seller_state") or "",
        "buyer_name": buyer_name,
        "buyer_email": buyer_email,
        "buyer_address": order.get("billing_address") or "",
        "buyer_state": order.get("billing_state") or "",
        "buyer_gstin": order.get("gstin") or "",
        "gst_rate": gst_rate,
        "tax_type": tax_type,
        "taxable_amount": taxable_amount,
        "cgst_amount": round(tax_amount / 2, 2) if tax_type == "CGST_SGST" else 0,
        "sgst_amount": round(tax_amount / 2, 2) if tax_type == "CGST_SGST" else 0,
        "igst_amount": tax_amount if tax_type == "IGST" else 0,
        "total_amount": total_amount,
        "currency": order.get("currency", "INR"),
        "created_at": now_iso(),
    }

    pdf_bytes = _render_pdf(invoice)
    filename = f"{new_id().replace('-', '')}.pdf"
    with open(PDF_DIR / filename, "wb") as f:
        f.write(pdf_bytes)

    media_doc = {
        "id": new_id(), "filename": filename, "original_name": f"Invoice-{invoice['invoice_number'].replace('/', '-')}.pdf",
        "kind": "pdf", "size_bytes": len(pdf_bytes), "alt_text": "", "caption": "", "credit": "",
        "protected": True, "uploaded_by": "system", "uploaded_at": now_iso(),
    }
    await db.media.insert_one(media_doc)
    invoice["pdf_media_id"] = media_doc["id"]

    await db.invoices.insert_one(invoice)
    await db.orders.update_one({"id": order["id"]}, {"$set": {"invoice_id": invoice["id"], "invoice_number": invoice["invoice_number"]}})

    await send_invoice_email(buyer_email, invoice["invoice_number"], order["report_title"], pdf_bytes, f"Invoice-{invoice['invoice_number'].replace('/', '-')}.pdf")

    invoice.pop("_id", None)
    return invoice

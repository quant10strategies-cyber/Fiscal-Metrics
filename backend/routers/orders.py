import os
import razorpay
from fastapi import APIRouter, Depends, HTTPException, Request
from database import db
from models import CreateOrderIn, VerifyPaymentIn, new_id, now_iso
from deps import get_current_user
from email_service import send_purchase_confirmation
from invoice_service import create_and_send_invoice
from rate_limit import limiter
from audit import log_action

router = APIRouter(prefix="/api/orders", tags=["orders"])


def get_client() -> razorpay.Client:
    key_id = os.environ["RAZORPAY_KEY_ID"]
    key_secret = os.environ["RAZORPAY_KEY_SECRET"]
    return razorpay.Client(auth=(key_id, key_secret))


@router.post("")
@limiter.limit("15/hour")
async def create_order(request: Request, payload: CreateOrderIn, user: dict = Depends(get_current_user)):
    report = await db.reports.find_one({"slug": payload.report_slug, "status": "published"})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.get("access_type") != "premium":
        raise HTTPException(status_code=400, detail="This report is not available for purchase")

    existing_entitlement = await db.entitlements.find_one({"user_id": user["id"], "report_id": report["id"], "status": "active"})
    if existing_entitlement:
        raise HTTPException(status_code=400, detail="You already own this report")

    price = report.get("sale_price") or report.get("regular_price")
    if not price or price <= 0:
        raise HTTPException(status_code=400, detail="This report does not have a valid price configured")
    amount_paise = int(round(price * 100))
    currency = report.get("currency", "INR")

    client = get_client()
    receipt = f"fm-{new_id()[:12]}"
    razor_order = client.order.create({"amount": amount_paise, "currency": currency, "receipt": receipt, "payment_capture": 1})

    order_doc = {
        "id": new_id(),
        "user_id": user["id"],
        "report_id": report["id"],
        "report_slug": report["slug"],
        "report_title": report["title"],
        "amount": amount_paise,
        "currency": currency,
        "razorpay_order_id": razor_order["id"],
        "receipt": receipt,
        "status": "created",
        "billing_name": payload.billing_name or user.get("name", ""),
        "billing_email": payload.billing_email or user.get("email", ""),
        "billing_phone": payload.billing_phone,
        "billing_address": payload.billing_address,
        "billing_country": payload.billing_country,
        "billing_state": payload.billing_state,
        "billing_postal_code": payload.billing_postal_code,
        "company": payload.company,
        "gstin": payload.gstin,
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    await db.orders.insert_one(order_doc)

    return {
        "order_id": razor_order["id"],
        "amount": amount_paise,
        "currency": currency,
        "key_id": os.environ["RAZORPAY_KEY_ID"],
        "report_title": report["title"],
        "internal_order_id": order_doc["id"],
    }


@router.post("/verify")
@limiter.limit("20/hour")
async def verify_payment(request: Request, payload: VerifyPaymentIn, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"razorpay_order_id": payload.razorpay_order_id, "user_id": user["id"]})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    client = get_client()
    try:
        client.utility.verify_payment_signature({
            "razorpay_order_id": payload.razorpay_order_id,
            "razorpay_payment_id": payload.razorpay_payment_id,
            "razorpay_signature": payload.razorpay_signature,
        })
    except razorpay.errors.SignatureVerificationError:
        await log_action(user["id"], "payment_signature_failed", "order", order["id"])
        raise HTTPException(status_code=400, detail="Payment verification failed")

    payment_details = client.payment.fetch(payload.razorpay_payment_id)
    if payment_details.get("status") not in ("captured", "authorized"):
        raise HTTPException(status_code=400, detail="Payment has not been captured")
    if payment_details.get("order_id") != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Payment does not match this order")

    existing_payment = await db.payments.find_one({"razorpay_payment_id": payload.razorpay_payment_id})
    if not existing_payment:
        await db.payments.insert_one({
            "id": new_id(), "order_id": order["id"], "razorpay_payment_id": payload.razorpay_payment_id,
            "status": payment_details.get("status"), "method": payment_details.get("method", ""),
            "verified_at": now_iso(),
        })

    if order["status"] not in ("paid", "captured"):
        await db.orders.update_one({"id": order["id"]}, {"$set": {"status": "captured", "updated_at": now_iso()}})
        existing_ent = await db.entitlements.find_one({"user_id": user["id"], "report_id": order["report_id"], "status": "active"})
        if not existing_ent:
            await db.entitlements.insert_one({
                "id": new_id(), "user_id": user["id"], "report_id": order["report_id"], "order_id": order["id"],
                "status": "active", "granted_at": now_iso(),
            })
            await db.reports.update_one({"id": order["report_id"]}, {"$inc": {"purchase_count": 1}})
        await send_purchase_confirmation(order["billing_email"] or user["email"], order["report_title"], order["id"])
        await log_action(user["id"], "payment_verified", "order", order["id"])
        refreshed_order = await db.orders.find_one({"id": order["id"]})
        await create_and_send_invoice(refreshed_order, order["billing_email"] or user["email"], order["billing_name"] or user["name"])

    return {"detail": "Payment verified", "report_slug": order["report_slug"]}


@router.get("/my")
async def my_orders(user: dict = Depends(get_current_user)):
    return [o async for o in db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort([("created_at", -1)])]

import os
import razorpay
from fastapi import APIRouter, Request, HTTPException
from database import db
from models import new_id, now_iso
from audit import log_action
from invoice_service import create_and_send_invoice

router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


@router.post("/razorpay")
async def razorpay_webhook(request: Request):
    raw_body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    secret = os.environ.get("RAZORPAY_WEBHOOK_SECRET", "")

    client = razorpay.Client(auth=(os.environ["RAZORPAY_KEY_ID"], os.environ["RAZORPAY_KEY_SECRET"]))
    try:
        client.utility.verify_webhook_signature(raw_body.decode("utf-8"), signature, secret)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    import json
    event = json.loads(raw_body)
    event_id = event.get("id") or event.get("event") + str(event.get("created_at", ""))

    existing = await db.webhook_events.find_one({"razorpay_event_id": event_id})
    if existing:
        return {"status": "already_processed"}

    await db.webhook_events.insert_one({"id": new_id(), "razorpay_event_id": event_id, "event_type": event.get("event"), "received_at": now_iso()})

    event_type = event.get("event", "")
    payload = event.get("payload", {})

    if event_type == "payment.captured":
        payment_entity = payload.get("payment", {}).get("entity", {})
        order_id = payment_entity.get("order_id")
        order = await db.orders.find_one({"razorpay_order_id": order_id})
        if order and order["status"] not in ("paid", "captured"):
            await db.orders.update_one({"id": order["id"]}, {"$set": {"status": "captured", "updated_at": now_iso()}})
            existing_ent = await db.entitlements.find_one({"user_id": order["user_id"], "report_id": order["report_id"], "status": "active"})
            if not existing_ent:
                await db.entitlements.insert_one({
                    "id": new_id(), "user_id": order["user_id"], "report_id": order["report_id"], "order_id": order["id"],
                    "status": "active", "granted_at": now_iso(),
                })
            buyer = await db.users.find_one({"id": order["user_id"]})
            if buyer:
                refreshed_order = await db.orders.find_one({"id": order["id"]})
                await create_and_send_invoice(refreshed_order, order.get("billing_email") or buyer["email"], order.get("billing_name") or buyer["name"])

    elif event_type == "payment.failed":
        payment_entity = payload.get("payment", {}).get("entity", {})
        order_id = payment_entity.get("order_id")
        await db.orders.update_one({"razorpay_order_id": order_id}, {"$set": {"status": "failed", "updated_at": now_iso()}})

    elif event_type in ("refund.processed", "payment.refunded"):
        payment_entity = payload.get("payment", {}).get("entity", {})
        order_id = payment_entity.get("order_id")
        order = await db.orders.find_one({"razorpay_order_id": order_id})
        if order:
            amount_refunded = payment_entity.get("amount_refunded", 0)
            new_status = "refunded" if amount_refunded >= order.get("amount", 0) else "partially_refunded"
            await db.orders.update_one({"id": order["id"]}, {"$set": {"status": new_status, "updated_at": now_iso()}})
            await db.entitlements.update_many({"order_id": order["id"]}, {"$set": {"status": "revoked"}})

    return {"status": "processed"}

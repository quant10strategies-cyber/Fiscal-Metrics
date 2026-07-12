from fastapi import APIRouter, Request, HTTPException
from database import db
from models import NewsletterIn, ContactIn, EnterpriseIn, new_id, now_iso
from email_service import send_enquiry_ack
from rate_limit import limiter

router = APIRouter(prefix="/api", tags=["forms"])


@router.post("/newsletter/subscribe")
@limiter.limit("5/hour")
async def subscribe(request: Request, payload: NewsletterIn):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    if not payload.consent:
        raise HTTPException(status_code=400, detail="Consent is required to subscribe")
    email = payload.email.lower()
    await db.newsletter_subscribers.update_one(
        {"email": email},
        {"$set": {"email": email, "name": payload.name, "consent": True, "subscribed_at": now_iso()}},
        upsert=True,
    )
    return {"detail": "Subscribed successfully"}


@router.post("/contact")
@limiter.limit("5/hour")
async def contact(request: Request, payload: ContactIn):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    doc = {"id": new_id(), "name": payload.name, "email": payload.email, "subject": payload.subject, "message": payload.message, "status": "new", "created_at": now_iso()}
    await db.contact_enquiries.insert_one(doc)
    await send_enquiry_ack(payload.email, "support")
    return {"detail": "Your message has been received. We will respond shortly."}


@router.post("/enterprise-enquiry")
@limiter.limit("5/hour")
async def enterprise_enquiry(request: Request, payload: EnterpriseIn):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    doc = {
        "id": new_id(), "name": payload.name, "email": payload.email, "company": payload.company,
        "phone": payload.phone, "report_slug": payload.report_slug, "requirement": payload.requirement,
        "status": "new", "created_at": now_iso(),
    }
    await db.enterprise_enquiries.insert_one(doc)
    await send_enquiry_ack(payload.email, "enterprise research")
    return {"detail": "Your enterprise enquiry has been received. Our team will contact you shortly."}

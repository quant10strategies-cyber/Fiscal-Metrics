from fastapi import APIRouter
from database import db

router = APIRouter(prefix="/api/settings", tags=["settings"])

PUBLIC_FIELDS = [
    "site_name", "tagline", "legal_entity_name", "logo_header", "logo_mobile", "logo_footer", "logo_dark",
    "favicon", "social_share_image", "contact_email", "contact_phone", "contact_address", "social_links",
    "reports_published", "surveys_completed", "professionals_surveyed", "sectors_covered", "countries_compared",
    "data_points_analysed", "ga4_id", "gtm_id", "gsc_verification", "bing_verification", "clarity_id", "meta_pixel_id", "meta_pixel_enabled",
    "linkedin_insight_id", "linkedin_insight_enabled", "razorpay_mode",
]


@router.get("/public")
async def get_public_settings():
    settings = await db.site_settings.find_one({"id": "singleton"}, {"_id": 0}) or {}
    return {k: settings.get(k) for k in PUBLIC_FIELDS}

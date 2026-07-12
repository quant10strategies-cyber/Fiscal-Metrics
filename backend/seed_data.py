import os
import logging
from datetime import datetime, timezone, timedelta
from database import db
from models import new_id, now_iso
from security_utils import hash_password, verify_password

logger = logging.getLogger("seed_data")

RESEARCH_AREAS = [
    {"name": "Tax & Regulation", "slug": "tax-regulation", "description": "Tax policy, compliance and regulatory intelligence across Indian and cross-border frameworks.", "display_order": 1},
    {"name": "Audit, Accounting & Reporting", "slug": "audit-accounting-reporting", "description": "Audit quality, financial reporting standards and assurance practice research.", "display_order": 2},
    {"name": "Economy & Public Finance", "slug": "economy-public-finance", "description": "Macroeconomic trends, fiscal policy and public finance benchmarking.", "display_order": 3},
    {"name": "Cross-Border, Trade & Capital Flows", "slug": "cross-border-trade-capital-flows", "description": "International trade exposure, capital flows and cross-border regulatory research.", "display_order": 4},
    {"name": "Governance, ESG & Institutional Risk", "slug": "governance-esg-institutional-risk", "description": "Governance standards, ESG disclosure and institutional risk assessment.", "display_order": 5},
    {"name": "Technology, Fintech & AI", "slug": "technology-fintech-ai", "description": "Fintech regulation, digital infrastructure and applied AI adoption research.", "display_order": 6},
    {"name": "Professional Services & Careers", "slug": "professional-services-careers", "description": "Compensation, talent and economics of the professional services sector.", "display_order": 7},
    {"name": "Surveys, Benchmarks & Indices", "slug": "surveys-benchmarks-indices", "description": "Proprietary surveys, composite indices and comparative benchmarking studies.", "display_order": 8},
]

REPORTS = [
    {"title": "GST Portal Glitch Report 2026", "area": "tax-regulation", "excerpt": "An assessment of recurring technical failures on India's GST filing infrastructure and their compliance cost.", "access_type": "free", "year": 2026},
    {"title": "India's Emerging Tax Consulting Landscape 2026", "area": "tax-regulation", "excerpt": "Structural shifts in India's tax advisory market amid regulatory and technological change.", "access_type": "premium", "price": 4999, "year": 2026},
    {"title": "CA Practice Economics Survey 2026", "area": "professional-services-careers", "excerpt": "A benchmarking survey of practice economics across chartered accountancy firms in India.", "access_type": "premium", "price": 6999, "year": 2026},
    {"title": "Income Tax Portal Reliability Report 2026", "area": "tax-regulation", "excerpt": "Independent uptime and reliability analysis of India's income tax e-filing systems.", "access_type": "free", "year": 2026},
    {"title": "India Audit Quality Outlook 2026", "area": "audit-accounting-reporting", "excerpt": "A review of audit quality indicators and inspection findings across listed entities.", "access_type": "premium", "price": 7999, "year": 2026},
    {"title": "Cross-Border Tax and FEMA Outlook 2026", "area": "cross-border-trade-capital-flows", "excerpt": "Regulatory outlook for cross-border taxation and foreign exchange management compliance.", "access_type": "premium", "price": 5999, "year": 2026},
    {"title": "India Sovereign Risk Monitor 2026", "area": "economy-public-finance", "excerpt": "A composite assessment of India's sovereign risk indicators against global peers.", "access_type": "premium", "price": 8999, "year": 2026},
    {"title": "India Capital Flows Review 2026", "area": "cross-border-trade-capital-flows", "excerpt": "Trends in FDI, FPI and cross-border capital movement affecting Indian markets.", "access_type": "free", "year": 2026},
    {"title": "Global Trade Exposure Index 2026", "area": "surveys-benchmarks-indices", "excerpt": "A comparative index measuring trade exposure across major economies.", "access_type": "members", "year": 2026},
    {"title": "Fintech Regulation and Adoption Report 2026", "area": "technology-fintech-ai", "excerpt": "Regulatory developments and adoption metrics shaping India's fintech sector.", "access_type": "premium", "price": 6499, "year": 2026},
    {"title": "ESG Reporting Readiness Report 2026", "area": "governance-esg-institutional-risk", "excerpt": "Readiness benchmarking of Indian corporates against evolving ESG disclosure norms.", "access_type": "enterprise", "year": 2026},
    {"title": "Finance and Professional Services Compensation Report 2026", "area": "professional-services-careers", "excerpt": "Compensation benchmarks across finance and professional services roles in India.", "access_type": "premium", "price": 5499, "year": 2026},
]

ARTICLES = [
    {"title": "Why GST Portal Downtime Keeps Recurring", "area": "tax-regulation", "related_report": "gst-portal-glitch-report-2026", "excerpt": "A closer look at the structural causes behind repeated GST filing outages."},
    {"title": "What the Audit Quality Data Really Shows", "area": "audit-accounting-reporting", "related_report": "india-audit-quality-outlook-2026", "excerpt": "Reading between the lines of inspection findings across listed-entity audits."},
    {"title": "Capital Flows: Three Charts That Matter", "area": "cross-border-trade-capital-flows", "related_report": "india-capital-flows-review-2026", "excerpt": "Three data points that explain the shifting pattern of capital movement into India."},
]

LEGAL_PAGES = {
    "editorial-standards": "Fiscal Metrics Research maintains strict editorial standards. All research is independently produced, reviewed and approved prior to publication. Demonstration content — replace before publication.",
    "research-independence-policy": "Fiscal Metrics maintains editorial independence from sponsors, advertisers and data providers. Demonstration content — replace before publication.",
    "corrections-policy": "Fiscal Metrics publishes correction notices transparently against the original report or article. Demonstration content — replace before publication.",
    "research-methodology": "Our research process follows five stages: research question, source collection, data validation, analytical framework, and review and publication. Demonstration content — replace before publication.",
    "source-and-citation-policy": "All sources are documented and cited in accordance with our citation policy. Demonstration content — replace before publication.",
    "terms-of-use": "These Terms of Use govern access to the Fiscal Metrics platform. Demonstration content — replace before publication.",
    "privacy-policy": "This Privacy Policy explains how Fiscal Metrics collects and processes personal data. Demonstration content — replace before publication.",
    "cookie-policy": "This Cookie Policy explains the use of cookies on the Fiscal Metrics platform. Demonstration content — replace before publication.",
    "refund-and-cancellation-policy": "Refunds for premium report purchases are handled in accordance with this policy. Demonstration content — replace before publication.",
    "report-licensing-terms": "Report licensing terms govern personal and enterprise use of purchased reports. Demonstration content — replace before publication.",
    "disclaimer": "Fiscal Metrics research is provided for informational purposes only and does not constitute financial or legal advice. Demonstration content — replace before publication.",
    "accessibility-statement": "Fiscal Metrics is committed to WCAG 2.2 AA accessibility standards. Demonstration content — replace before publication.",
    "contact-and-grievance-information": "For grievances, contact grievance@fiscalmetrics.example. Demonstration content — replace before publication.",
    "about": "Fiscal Metrics is an independent fiscal, economic and institutional research platform published by Quant10 Fiscal Strategies Private Limited. Demonstration content — replace before publication.",
    "methodology": "Our methodology combines primary surveys, secondary data validation and structured analytical frameworks. Demonstration content — replace before publication.",
    "enterprise-research": "Fiscal Metrics offers custom research, sponsored research with editorial independence, enterprise licences and benchmark studies. Demonstration content — replace before publication.",
}


async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@fiscalmetrics.example").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "")
    if not admin_password:
        logger.warning("ADMIN_PASSWORD not set in environment; skipping admin seed")
        return
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": new_id(), "name": "Fiscal Metrics Admin", "email": admin_email,
            "password_hash": hash_password(admin_password), "role": "super_admin", "is_active": True,
            "email_verified": True, "mfa_enabled": False, "mfa_secret": None, "mfa_recovery_codes": [],
            "newsletter_opt_in": False, "gstin": "", "billing_profile": {}, "created_at": now_iso(),
        })
        logger.info(f"Seeded super admin: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    demo_email = "reader@fiscalmetrics.example"
    demo_password = "Reader@Demo2026"
    if not await db.users.find_one({"email": demo_email}):
        await db.users.insert_one({
            "id": new_id(), "name": "Demo Reader", "email": demo_email,
            "password_hash": hash_password(demo_password), "role": "user", "is_active": True,
            "email_verified": True, "mfa_enabled": False, "mfa_secret": None, "mfa_recovery_codes": [],
            "newsletter_opt_in": False, "gstin": "", "billing_profile": {}, "created_at": now_iso(),
        })

    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Super Admin\n")
        f.write(f"- Email: {admin_email}\n- Password: (value of ADMIN_PASSWORD in backend/.env)\n- Role: super_admin\n- MFA: disabled by default; enable via Account > Security\n\n")
        f.write("## Demo Registered User\n")
        f.write(f"- Email: {demo_email}\n- Password: {demo_password}\n- Role: user\n\n")
        f.write("## Razorpay\n- Mode: Test\n- Use Razorpay test card 4111 1111 1111 1111, any future expiry, any CVV, OTP 1234 (or UPI success simulation)\n\n")
        f.write("## Key Endpoints\n- /api/auth/login /api/auth/register /api/auth/me\n- Admin panel: /admin/login\n")


async def seed_taxonomy():
    for area in RESEARCH_AREAS:
        existing = await db.research_areas.find_one({"slug": area["slug"]})
        if not existing:
            await db.research_areas.insert_one({**area, "id": new_id(), "icon": "", "created_at": now_iso()})

    if not await db.authors.find_one({"slug": "fiscal-metrics-research"}):
        await db.authors.insert_one({
            "id": new_id(), "name": "Fiscal Metrics Research", "slug": "fiscal-metrics-research",
            "title": "Research Desk", "bio": "All reports and articles are published in the name of Fiscal Metrics Research, our institutional research desk.",
            "photo": "", "email": "research@fiscalmetrics.example", "created_at": now_iso(),
        })


async def seed_reports():
    if await db.reports.count_documents({}) >= len(REPORTS):
        return
    from utils import slugify
    base_date = datetime.now(timezone.utc) - timedelta(days=90)
    for i, r in enumerate(REPORTS):
        slug = slugify(r["title"])
        if await db.reports.find_one({"slug": slug}):
            continue
        pub_date = (base_date + timedelta(days=i * 6)).isoformat()
        doc = {
            "id": new_id(), "title": r["title"], "subtitle": "Demonstration content — replace before publication.",
            "slug": slug, "short_excerpt": r["excerpt"], "executive_summary": r["excerpt"],
            "full_description": f"{r['excerpt']} This is demonstration content prepared for interface testing and must be replaced with verified research before publication.",
            "primary_research_area": r["area"], "secondary_research_areas": [], "tags": [r["area"], str(r["year"])],
            "lead_author": "Fiscal Metrics Research", "co_authors": [], "reviewer": "Fiscal Metrics Research",
            "publication_date": pub_date, "updated_date": pub_date, "report_year": r["year"], "edition": "1st Edition",
            "version": "1.0", "report_number": f"FM-{2026}-{i+1:03d}", "language": "English",
            "geographic_coverage": ["India"], "industries": ["Cross-Sector"],
            "access_type": r["access_type"], "regular_price": r.get("price", 0), "sale_price": None, "currency": "INR",
            "tax_inclusive": True, "personal_licence_text": "Licensed for single-user personal use.",
            "enterprise_licence_text": "Licensed for organisation-wide use under an Enterprise Licence.",
            "free_download_mode": "account_required", "purchase_cta_text": "Buy Report", "download_cta_text": "Download Free Report",
            "key_findings": ["Demonstration finding one — replace before publication.", "Demonstration finding two — replace before publication.", "Demonstration finding three — replace before publication."],
            "headline_statistics": [{"label": "Demonstration metric", "value": "—"}],
            "table_of_contents": ["Executive Summary", "Key Findings", "Methodology", "Detailed Analysis", "Appendix"],
            "methodology": "Demonstration methodology note — replace before publication.",
            "survey_sample": "Demonstration sample description — replace before publication.",
            "data_sources": "Demonstration data sources — replace before publication.",
            "limitations": "Demonstration limitations note — replace before publication.",
            "disclaimer": "This report contains demonstration content and must not be treated as verified research.",
            "suggested_citation": f"Fiscal Metrics Research ({r['year']}). {r['title']}. Fiscal Metrics.",
            "correction_note": "", "version_history": [{"version": "1.0", "date": pub_date, "note": "Initial publication"}],
            "faqs": [], "related_reports": [], "related_insights": [],
            "cover_image": "", "thumbnail_image": "", "social_image": "", "full_pdf": "", "sample_pdf": "",
            "supporting_images": [], "dataset_url": "", "alt_text": r["title"], "caption": "", "credit": "Fiscal Metrics Research",
            "featured": i == 0, "homepage": True, "latest": True, "trending": i < 3, "display_order": i,
            "hide_from_archive": False, "allow_indexing": True, "allow_pdf_indexing": False,
            "show_download_count": True, "show_view_count": True, "status": "published", "scheduled_publish_at": "",
            "page_count": 24, "file_size_mb": 1.2,
            "seo": {"meta_title": r["title"], "meta_description": r["excerpt"][:155], "focus_keyword": r["area"], "secondary_keywords": [], "canonical_url": "", "noindex": False, "nofollow": False, "og_title": r["title"], "og_description": r["excerpt"][:195], "og_image": "", "twitter_title": r["title"], "twitter_description": r["excerpt"][:195]},
            "view_count": 0, "download_count": 0, "purchase_count": 0,
            "created_at": now_iso(), "created_by": "seed", "updated_at": now_iso(),
        }
        await db.reports.insert_one(doc)


async def seed_articles():
    if await db.articles.count_documents({}) >= len(ARTICLES):
        return
    from utils import slugify
    for i, a in enumerate(ARTICLES):
        slug = slugify(a["title"])
        if await db.articles.find_one({"slug": slug}):
            continue
        pub_date = (datetime.now(timezone.utc) - timedelta(days=i * 4)).isoformat()
        body = f"<p>{a['excerpt']} This is demonstration editorial content prepared for interface testing.</p><h2>Context</h2><p>Demonstration analysis paragraph — replace before publication.</p><blockquote>Demonstration pull quote — replace before publication.</blockquote>"
        doc = {
            "id": new_id(), "title": a["title"], "subtitle": "Demonstration content — replace before publication.",
            "slug": slug, "excerpt": a["excerpt"], "body_html": body, "research_area": a["area"], "tags": [a["area"]],
            "author": "Fiscal Metrics Research", "reviewer": "Fiscal Metrics Research", "publication_date": pub_date,
            "updated_date": pub_date, "reading_time": 6, "featured_image": "", "social_image": "",
            "image_alt_text": a["title"], "caption": "", "image_credit": "Fiscal Metrics Research",
            "related_report": a["related_report"], "key_findings": ["Demonstration insight — replace before publication."],
            "sources": ["Demonstration source — replace before publication."], "footnotes": [],
            "methodology_note": "Demonstration methodology note.", "disclaimer": "This is demonstration editorial content.",
            "faqs": [], "related_articles": [], "related_reports": [a["related_report"]], "status": "published",
            "featured": i == 0, "homepage": True, "display_order": i,
            "seo": {"meta_title": a["title"], "meta_description": a["excerpt"][:155], "focus_keyword": a["area"], "secondary_keywords": [], "canonical_url": "", "noindex": False, "nofollow": False, "og_title": a["title"], "og_description": a["excerpt"][:195], "og_image": "", "twitter_title": a["title"], "twitter_description": a["excerpt"][:195]},
            "view_count": 0, "created_at": now_iso(), "created_by": "seed", "updated_at": now_iso(),
        }
        await db.articles.insert_one(doc)


async def seed_pages():
    for slug, content in LEGAL_PAGES.items():
        if await db.pages.find_one({"slug": slug}):
            continue
        title = slug.replace("-", " ").title()
        await db.pages.insert_one({
            "id": new_id(), "title": title, "slug": slug, "content_html": f"<p>{content}</p>", "noindex": False,
            "seo": {"meta_title": title, "meta_description": content[:155], "focus_keyword": "", "secondary_keywords": [], "canonical_url": "", "noindex": False, "nofollow": False, "og_title": title, "og_description": content[:195], "og_image": "", "twitter_title": title, "twitter_description": content[:195]},
            "created_at": now_iso(), "updated_at": now_iso(),
        })


async def seed_settings():
    if await db.site_settings.find_one({"id": "singleton"}):
        return
    await db.site_settings.insert_one({
        "id": "singleton", "site_name": "Fiscal Metrics", "tagline": "Research. Insight. Impact.",
        "legal_entity_name": "Quant10 Fiscal Strategies Private Limited",
        "logo_header": "", "logo_mobile": "", "logo_footer": "", "logo_dark": "", "favicon": "", "social_share_image": "",
        "contact_email": "research@fiscalmetrics.example", "contact_phone": "", "contact_address": "",
        "social_links": {}, "reports_published": 12, "surveys_completed": 4, "professionals_surveyed": 1200,
        "sectors_covered": 9, "countries_compared": 18, "data_points_analysed": 42000,
        "ga4_id": "", "gsc_verification": "", "bing_verification": "", "clarity_id": "",
        "meta_pixel_id": "", "meta_pixel_enabled": False, "linkedin_insight_id": "", "linkedin_insight_enabled": False,
        "featured_report_slug": "", "razorpay_mode": "test",
    })


async def seed_all():
    await seed_admin()
    await seed_taxonomy()
    await seed_reports()
    await seed_articles()
    await seed_pages()
    await seed_settings()

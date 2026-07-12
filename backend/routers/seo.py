import os
from xml.sax.saxutils import escape
from fastapi import APIRouter, Response
from database import db
from models import now_iso

router = APIRouter(tags=["seo"])


def base_url() -> str:
    return os.environ.get("SITE_BASE_URL", "").rstrip("/")


def url_entry(loc: str, lastmod: str = "") -> str:
    lm = f"<lastmod>{escape(lastmod)}</lastmod>" if lastmod else ""
    return f"<url><loc>{escape(loc)}</loc>{lm}</url>"


@router.get("/robots.txt")
async def robots_txt():
    base = base_url()
    content = f"""User-agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /checkout
Disallow: /payment-success
Disallow: /payment-pending
Disallow: /payment-failure
Disallow: /cart
Disallow: /api/downloads/signed/
Disallow: /api/admin
Disallow: /api/account
Disallow: /api/invoices
Disallow: /api/orders
Disallow: /api/webhooks

Sitemap: {base}/sitemap.xml
"""
    return Response(content=content, media_type="text/plain")


@router.get("/sitemap.xml")
async def sitemap_index():
    base = base_url()
    parts = ["pages", "reports", "insights", "research-areas", "authors"]
    body = "".join(f"<sitemap><loc>{base}/sitemap-{p}.xml</loc></sitemap>" for p in parts)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</sitemapindex>'
    return Response(content=xml, media_type="application/xml")


@router.get("/sitemap-pages.xml")
async def sitemap_pages():
    base = base_url()
    static_paths = ["", "/research", "/insights", "/research-areas", "/methodology", "/about", "/team",
                     "/enterprise", "/newsletter", "/contact", "/pricing"]
    entries = [url_entry(f"{base}{p}") for p in static_paths]
    pages = db.pages.find({"noindex": {"$ne": True}, "seo.noindex": {"$ne": True}}, {"_id": 0})
    async for p in pages:
        entries.append(url_entry(f"{base}/legal/{p['slug']}", p.get("updated_at", "")))
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{"".join(entries)}</urlset>'
    return Response(content=xml, media_type="application/xml")


@router.get("/sitemap-reports.xml")
async def sitemap_reports():
    base = base_url()
    entries = []
    cursor = db.reports.find({"status": "published", "allow_indexing": {"$ne": False}, "seo.noindex": {"$ne": True}}, {"_id": 0})
    async for r in cursor:
        entries.append(url_entry(f"{base}/research/{r['slug']}", r.get("updated_at", r.get("publication_date", ""))))
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{"".join(entries)}</urlset>'
    return Response(content=xml, media_type="application/xml")


@router.get("/sitemap-insights.xml")
async def sitemap_insights():
    base = base_url()
    entries = []
    cursor = db.articles.find({"status": "published", "seo.noindex": {"$ne": True}}, {"_id": 0})
    async for a in cursor:
        entries.append(url_entry(f"{base}/insights/{a['slug']}", a.get("updated_at", a.get("publication_date", ""))))
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{"".join(entries)}</urlset>'
    return Response(content=xml, media_type="application/xml")


@router.get("/sitemap-research-areas.xml")
async def sitemap_research_areas():
    base = base_url()
    entries = []
    cursor = db.research_areas.find({}, {"_id": 0})
    async for a in cursor:
        entries.append(url_entry(f"{base}/research-area/{a['slug']}", a.get("updated_at", a.get("created_at", ""))))
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{"".join(entries)}</urlset>'
    return Response(content=xml, media_type="application/xml")


@router.get("/sitemap-authors.xml")
async def sitemap_authors():
    base = base_url()
    entries = []
    cursor = db.authors.find({}, {"_id": 0})
    async for a in cursor:
        entries.append(url_entry(f"{base}/author/{a['slug']}", a.get("updated_at", a.get("created_at", ""))))
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{"".join(entries)}</urlset>'
    return Response(content=xml, media_type="application/xml")

"""
Lightweight server-side "dynamic rendering" for search engine and social-media crawlers.

The React frontend is a client-rendered SPA (CRA), so raw HTTP fetches (used by
Googlebot's first crawl pass, and by ALL social-media link-unfurlers such as
Twitter/X, LinkedIn, Facebook, WhatsApp, Slack — none of which execute JavaScript)
never see per-page <title>, meta description, canonical, Open Graph tags or
structured data; they only see the static index.html shell.

This endpoint is invoked by a User-Agent-based middleware in the frontend's
setupProxy.js ONLY for known bots/crawlers requesting a "prerenderable" public
path. It returns a minimal, fully server-rendered HTML document with correct
metadata, structured data, visible text content and crawlable <a href> links —
with the correct HTTP status code (200 / 404 / 301) for that specific URL.
Regular human visitors never hit this endpoint; they always get the full CRA SPA.
"""
import html as html_lib
import re
from fastapi import APIRouter, Response
from database import db
from models import now_iso

router = APIRouter(tags=["prerender"])


def base_url() -> str:
    import os
    return os.environ.get("SITE_BASE_URL", "").rstrip("/")


def esc(s) -> str:
    return html_lib.escape(str(s or ""))


def render_html(*, title, description, canonical_path, og_image=None, noindex=False,
                 nofollow=False, json_ld=None, heading, body_html="", links_html="") -> str:
    base = base_url()
    canonical = f"{base}{canonical_path}"
    robots = f"{'noindex' if noindex else 'index'}, {'nofollow' if nofollow else 'follow'}"
    og_image_tag = f'<meta property="og:image" content="{esc(og_image)}"/><meta name="twitter:image" content="{esc(og_image)}"/>' if og_image else ""
    json_ld_tags = "".join(f'<script type="application/ld+json">{s}</script>' for s in (json_ld or []))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>{esc(title)} | Fiscal Metrics</title>
<meta name="description" content="{esc(description)}"/>
<link rel="canonical" href="{esc(canonical)}"/>
<meta name="robots" content="{robots}"/>
<meta property="og:title" content="{esc(title)}"/>
<meta property="og:description" content="{esc(description)}"/>
<meta property="og:url" content="{esc(canonical)}"/>
<meta property="og:type" content="article"/>
{og_image_tag}
<meta name="twitter:card" content="summary_large_image"/>
{json_ld_tags}
</head>
<body>
<h1>{esc(heading)}</h1>
{body_html}
<nav>{links_html}</nav>
</body>
</html>"""


def article_json_ld(*, title, description, author, date_published, date_modified, image, canonical) -> str:
    import json
    base = base_url()
    data = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": description,
        "author": {"@type": "Person", "name": author} if author else {"@type": "Organization", "name": "Fiscal Metrics"},
        "publisher": {"@type": "Organization", "name": "Fiscal Metrics", "logo": {"@type": "ImageObject", "url": f"{base}/apple-touch-icon.png"}},
        "datePublished": date_published or None,
        "dateModified": date_modified or date_published or None,
        "image": [image] if image else None,
        "mainEntityOfPage": canonical,
    }
    return json.dumps({k: v for k, v in data.items() if v is not None})


NOT_FOUND_HTML = "<!DOCTYPE html><html lang=\"en\"><head><title>Page Not Found | Fiscal Metrics</title><meta name=\"robots\" content=\"noindex, nofollow\"/></head><body><h1>Page not found</h1><p>The page you are looking for does not exist or has been moved.</p></body></html>"


@router.get("/api/prerender")
async def prerender(path: str = "/"):
    base = base_url()
    path = "/" + path.strip("/") if path != "/" else "/"

    # Homepage
    if path == "/":
        settings = await db.site_settings.find_one({"id": "singleton"}, {"_id": 0}) or {}
        reports = [r async for r in db.reports.find({"status": "published"}, {"_id": 0, "slug": 1, "title": 1}).sort([("publication_date", -1)]).limit(10)]
        links = "".join(f'<a href="{base}/research/{esc(r["slug"])}">{esc(r["title"])}</a>' for r in reports)
        html = render_html(
            title="Fiscal Metrics — Independent Fiscal and Institutional Intelligence",
            description="Independent research on the forces shaping India's economic and institutional future.",
            canonical_path="/", heading="Fiscal Metrics",
            body_html="<p>Independent research on the forces shaping India's economic and institutional future. Tax policy, audit, cross-border regulation, sovereign risk, capital flows, global trade, fintech, ESG and professional services.</p>",
            links_html=links,
        )
        return Response(content=html, media_type="text/html")

    # Research library index
    if path == "/research":
        html = render_html(
            title="All Research", description="Browse the complete Fiscal Metrics research library.",
            canonical_path="/research", heading="All Research",
            links_html=f'<a href="{base}/research-areas">Research Areas</a>',
        )
        return Response(content=html, media_type="text/html")

    # Insights index
    if path == "/insights":
        html = render_html(
            title="Insights", description="Data-led articles from Fiscal Metrics Research.",
            canonical_path="/insights", heading="Insights",
        )
        return Response(content=html, media_type="text/html")

    # Individual report
    m = re.match(r"^/research/([a-z0-9-]+)$", path)
    if m:
        slug = m.group(1)
        report = await db.reports.find_one({"slug": slug}, {"_id": 0})
        if not report:
            report = await db.reports.find_one({"previous_slugs": slug, "status": "published"}, {"_id": 0})
            if report:
                return Response(status_code=301, headers={"Location": f"{base}/research/{report['slug']}"})
        if not report or report.get("status") != "published":
            return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)
        noindex = bool(report.get("seo", {}).get("noindex")) or report.get("allow_indexing") is False
        og_image = report.get("social_image") or report.get("cover_image")
        og_image_url = f"{base}/api/media/file/{og_image}" if og_image else None
        canonical_path = f"/research/{report['slug']}"
        seo = report.get("seo") or {}
        title = seo.get("meta_title") or report["title"]
        description = seo.get("meta_description") or report.get("short_excerpt") or ""
        jd = article_json_ld(title=report["title"], description=description, author=report.get("lead_author"),
                              date_published=report.get("publication_date"), date_modified=report.get("updated_at"),
                              image=og_image_url, canonical=f"{base}{canonical_path}")
        related = [r async for r in db.reports.find({"primary_research_area": report.get("primary_research_area"), "slug": {"$ne": slug}, "status": "published"}, {"_id": 0, "slug": 1, "title": 1}).limit(5)]
        links = "".join(f'<a href="{base}/research/{esc(r["slug"])}">{esc(r["title"])}</a>' for r in related)
        links += f'<a href="{base}/research">Research Library</a>'
        html = render_html(
            title=title, description=description, canonical_path=canonical_path, og_image=og_image_url,
            noindex=noindex, nofollow=bool(seo.get("nofollow")), json_ld=[jd], heading=report["title"],
            body_html=f"<p>{esc(report.get('executive_summary') or report.get('full_description') or '')}</p>",
            links_html=links,
        )
        return Response(content=html, media_type="text/html", status_code=200)

    # Individual insight/article
    m = re.match(r"^/insights/([a-z0-9-]+)$", path)
    if m:
        slug = m.group(1)
        article = await db.articles.find_one({"slug": slug}, {"_id": 0})
        if not article:
            article = await db.articles.find_one({"previous_slugs": slug, "status": "published"}, {"_id": 0})
            if article:
                return Response(status_code=301, headers={"Location": f"{base}/insights/{article['slug']}"})
        if not article or article.get("status") != "published":
            return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)
        noindex = bool(article.get("seo", {}).get("noindex"))
        og_image = article.get("social_image") or article.get("featured_image")
        og_image_url = f"{base}/api/media/file/{og_image}" if og_image else None
        canonical_path = f"/insights/{article['slug']}"
        seo = article.get("seo") or {}
        title = seo.get("meta_title") or article["title"]
        description = seo.get("meta_description") or article.get("excerpt") or ""
        jd = article_json_ld(title=article["title"], description=description, author=article.get("author"),
                              date_published=article.get("publication_date"), date_modified=article.get("updated_date"),
                              image=og_image_url, canonical=f"{base}{canonical_path}")
        html = render_html(
            title=title, description=description, canonical_path=canonical_path, og_image=og_image_url,
            noindex=noindex, nofollow=bool(seo.get("nofollow")), json_ld=[jd], heading=article["title"],
            body_html=f"<p>{esc(article.get('excerpt') or '')}</p>",
            links_html=f'<a href="{base}/insights">Insights</a>',
        )
        return Response(content=html, media_type="text/html", status_code=200)

    # Research area / category page
    m = re.match(r"^/research-area/([a-z0-9-]+)$", path)
    if m:
        slug = m.group(1)
        area = await db.research_areas.find_one({"slug": slug}, {"_id": 0})
        if not area:
            return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)
        reports = [r async for r in db.reports.find({"primary_research_area": slug, "status": "published"}, {"_id": 0, "slug": 1, "title": 1}).limit(20)]
        links = "".join(f'<a href="{base}/research/{esc(r["slug"])}">{esc(r["title"])}</a>' for r in reports)
        html = render_html(
            title=area["name"], description=area.get("description") or "", canonical_path=f"/research-area/{slug}",
            heading=area["name"], body_html=f"<p>{esc(area.get('description'))}</p>", links_html=links,
        )
        return Response(content=html, media_type="text/html")

    # Author page
    m = re.match(r"^/author/([a-z0-9-]+)$", path)
    if m:
        slug = m.group(1)
        author = await db.authors.find_one({"slug": slug}, {"_id": 0})
        if not author:
            return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)
        jd_data = {"@context": "https://schema.org", "@type": "Person", "name": author["name"], "jobTitle": author.get("title") or None, "description": author.get("bio") or None}
        import json
        jd = json.dumps({k: v for k, v in jd_data.items() if v})
        html = render_html(
            title=author["name"], description=author.get("bio") or "", canonical_path=f"/author/{slug}",
            heading=author["name"], body_html=f"<p>{esc(author.get('bio'))}</p>", json_ld=[jd],
        )
        return Response(content=html, media_type="text/html")

    # Static institutional pages
    if path in {"/about", "/methodology", "/team", "/pricing", "/research-areas"}:
        titles = {"/about": "About Fiscal Metrics", "/methodology": "Methodology", "/team": "Research Team", "/pricing": "Pricing", "/research-areas": "Research Areas"}
        html = render_html(title=titles[path], description="", canonical_path=path, heading=titles[path])
        return Response(content=html, media_type="text/html")

    # Legal / CMS pages
    m = re.match(r"^/legal/([a-z0-9-]+)$", path)
    if m:
        slug = m.group(1)
        page = await db.pages.find_one({"slug": slug}, {"_id": 0})
        if not page:
            return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)
        noindex = bool(page.get("noindex")) or bool(page.get("seo", {}).get("noindex"))
        html = render_html(
            title=page["title"], description=page.get("seo", {}).get("meta_description") or "",
            canonical_path=f"/legal/{slug}", noindex=noindex, heading=page["title"],
            body_html=page.get("content_html") or "",
        )
        return Response(content=html, media_type="text/html")

    return Response(content=NOT_FOUND_HTML, media_type="text/html", status_code=404)

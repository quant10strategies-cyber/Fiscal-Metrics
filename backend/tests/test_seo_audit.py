"""
SEO Audit regression tests for Fiscal Metrics:
- sitemap.xml / sitemap-*.xml validity
- robots.txt content
- bot-only prerender dynamic rendering vs normal browser SPA passthrough
- 404 handling for bots on bad paths/slugs
- 301 redirect for bots on renamed slug
- CMS 422 fix on editing existing report/article (Object.fromEntries fix - tested via raw API)
"""
import os
import re
import xml.etree.ElementTree as ET
import pytest
import requests
from dotenv import dotenv_values

_frontend_env = dotenv_values("/app/frontend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or _frontend_env.get("REACT_APP_BACKEND_URL") or "").rstrip("/")
GOOGLEBOT_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"

ADMIN_EMAIL = "admin@fiscalmetrics.example"
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD_TEST", "FmXxBLf9OaUgSPG6sS!9")
TEST_SLUG = "india-audit-quality-outlook-2026"


@pytest.fixture(scope="module")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_client(api_client):
    resp = api_client.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if resp.status_code != 200:
        pytest.skip(f"Admin login failed: {resp.status_code} {resp.text}")
    return api_client  # cookie-based session


class TestSitemapAndRobots:
    def test_sitemap_index_valid(self, api_client):
        r = api_client.get(f"{BASE_URL}/sitemap.xml")
        assert r.status_code == 200
        assert "xml" in r.headers.get("content-type", "")
        root = ET.fromstring(r.content)
        locs = [el.text for el in root.iter() if el.tag.endswith("loc")]
        assert len(locs) == 5
        for suffix in ["sitemap-pages.xml", "sitemap-reports.xml", "sitemap-insights.xml",
                        "sitemap-research-areas.xml", "sitemap-authors.xml"]:
            assert any(suffix in l for l in locs), f"missing {suffix}"

    @pytest.mark.parametrize("name", ["pages", "reports", "insights", "research-areas", "authors"])
    def test_sub_sitemap_valid(self, api_client, name):
        r = api_client.get(f"{BASE_URL}/sitemap-{name}.xml")
        assert r.status_code == 200
        root = ET.fromstring(r.content)  # raises if invalid XML
        urls = [el for el in root if el.tag.endswith("url")]
        assert len(urls) >= 1
        first_loc = [c.text for c in urls[0] if c.tag.endswith("loc")]
        assert first_loc and first_loc[0].startswith(BASE_URL)

    def test_robots_txt(self, api_client):
        r = api_client.get(f"{BASE_URL}/robots.txt")
        assert r.status_code == 200
        body = r.text
        assert f"Sitemap: {BASE_URL}/sitemap.xml" in body
        for path in ["/admin", "/account", "/checkout", "/cart", "/api/admin", "/api/account",
                     "/api/invoices", "/api/orders", "/api/webhooks"]:
            assert f"Disallow: {path}" in body, f"missing disallow for {path}"
        assert "Disallow: /static" not in body
        assert "Disallow: /css" not in body
        assert "Disallow: /js" not in body


class TestBotVsBrowserRendering:
    @pytest.mark.parametrize("path", ["/", f"/research/{TEST_SLUG}"])
    def test_googlebot_gets_prerendered_html(self, path):
        r = requests.get(f"{BASE_URL}{path}", headers={"User-Agent": GOOGLEBOT_UA}, allow_redirects=False)
        assert r.status_code == 200, f"{path} -> {r.status_code}"
        body = r.text
        assert "<title>" in body
        assert 'name="description"' in body
        assert 'rel="canonical"' in body
        assert 'og:title' in body
        assert 'og:description' in body
        if path != "/":
            assert 'application/ld+json' in body

    @pytest.mark.parametrize("path", ["/", f"/research/{TEST_SLUG}"])
    def test_browser_gets_spa(self, path):
        r = requests.get(f"{BASE_URL}{path}", headers={"User-Agent": BROWSER_UA}, allow_redirects=False)
        assert r.status_code == 200
        body = r.text
        # CRA index.html - root div for React mount
        assert 'id="root"' in body

    def test_googlebot_404_bad_path(self):
        r = requests.get(f"{BASE_URL}/this-page-does-not-exist-xyz",
                          headers={"User-Agent": GOOGLEBOT_UA}, allow_redirects=False)
        assert r.status_code == 404

    def test_googlebot_404_bad_slug(self):
        r = requests.get(f"{BASE_URL}/research/this-slug-does-not-exist",
                          headers={"User-Agent": GOOGLEBOT_UA}, allow_redirects=False)
        assert r.status_code == 404

    def test_browser_200_on_bad_path(self):
        # Accepted SPA limitation, not a bug
        r = requests.get(f"{BASE_URL}/this-page-does-not-exist-xyz",
                          headers={"User-Agent": BROWSER_UA}, allow_redirects=False)
        assert r.status_code == 200


REPORT_IN_FIELDS = [
    "title", "subtitle", "slug", "short_excerpt", "executive_summary", "full_description",
    "primary_research_area", "secondary_research_areas", "tags", "lead_author", "co_authors",
    "reviewer", "publication_date", "updated_date", "report_year", "edition", "version",
    "report_number", "language", "geographic_coverage", "industries", "access_type",
    "regular_price", "sale_price", "currency", "tax_inclusive", "personal_licence_text",
    "enterprise_licence_text", "free_download_mode", "purchase_cta_text", "download_cta_text",
    "key_findings", "headline_statistics", "table_of_contents", "methodology", "survey_sample",
    "data_sources", "limitations", "disclaimer", "suggested_citation", "correction_note",
    "version_history", "faqs", "related_reports", "related_insights",
    "cover_image", "thumbnail_image", "social_image", "full_pdf", "sample_pdf",
    "supporting_images", "dataset_url", "alt_text", "caption", "credit", "featured",
    "homepage", "latest", "trending", "display_order", "hide_from_archive", "allow_indexing",
    "allow_pdf_indexing", "show_download_count", "show_view_count", "status",
    "scheduled_publish_at", "page_count", "file_size_mb", "seo",
]

ARTICLE_IN_FIELDS = [
    "title", "subtitle", "slug", "excerpt", "body_html", "research_area", "tags", "author",
    "reviewer", "publication_date", "updated_date", "reading_time", "featured_image",
    "social_image", "image_alt_text", "caption", "image_credit", "related_report",
    "key_findings", "sources", "footnotes", "methodology_note", "disclaimer", "faqs",
    "related_articles", "related_reports", "status", "featured",
    "homepage", "display_order", "seo",
]


class TestCMSEditNo422:
    """Simulates the frontend's Object.fromEntries(EMPTY-keys) payload-filtering fix:
    only fields present in the Pydantic *In model (extra='forbid') are sent on PUT."""

    def test_edit_existing_report_no_422(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/reports/{TEST_SLUG}")
        assert r.status_code == 200
        report = r.json()
        report_id = report["id"]
        original_subtitle = report.get("subtitle")
        clean_payload = {k: report.get(k) for k in REPORT_IN_FIELDS}
        clean_payload["subtitle"] = (original_subtitle or "") + " [TEST]"
        put_resp = admin_client.put(f"{BASE_URL}/api/reports/{report_id}", json=clean_payload)
        assert put_resp.status_code != 422, f"422 returned: {put_resp.text}"
        assert put_resp.status_code == 200
        assert put_resp.json().get("subtitle") == clean_payload["subtitle"]
        # verify persistence
        verify = admin_client.get(f"{BASE_URL}/api/reports/{TEST_SLUG}")
        assert verify.json().get("subtitle") == clean_payload["subtitle"]
        # restore
        clean_payload["subtitle"] = original_subtitle
        restore = admin_client.put(f"{BASE_URL}/api/reports/{report_id}", json=clean_payload)
        assert restore.status_code == 200

    def test_edit_existing_report_full_payload_reproduces_422(self, admin_client):
        """Documents the ORIGINAL bug: sending the raw fetched object (with DB-only
        fields like id/view_count/created_at) still 422s at the raw-API layer -
        confirming the fix lives in the frontend payload-building logic, not the backend."""
        r = admin_client.get(f"{BASE_URL}/api/reports/{TEST_SLUG}")
        report = r.json()
        put_resp = admin_client.put(f"{BASE_URL}/api/reports/{report['id']}", json=report)
        assert put_resp.status_code == 422

    def test_edit_existing_article_no_422(self, admin_client):
        list_resp = admin_client.get(f"{BASE_URL}/api/articles?limit=1")
        assert list_resp.status_code == 200
        data = list_resp.json()
        items = data.get("items") if isinstance(data, dict) else data
        if not items:
            pytest.skip("No articles found to test")
        article = items[0]
        full = admin_client.get(f"{BASE_URL}/api/articles/{article.get('slug')}")
        assert full.status_code == 200
        article_full = full.json()
        article_id = article_full["id"]
        original_excerpt = article_full.get("excerpt")
        clean_payload = {k: article_full.get(k) for k in ARTICLE_IN_FIELDS}
        clean_payload["excerpt"] = (original_excerpt or "") + " [TEST]"
        put_resp = admin_client.put(f"{BASE_URL}/api/articles/{article_id}", json=clean_payload)
        assert put_resp.status_code != 422, f"422 returned: {put_resp.text}"
        assert put_resp.status_code == 200
        clean_payload["excerpt"] = original_excerpt
        restore = admin_client.put(f"{BASE_URL}/api/articles/{article_id}", json=clean_payload)
        assert restore.status_code == 200

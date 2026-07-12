"""Backend API tests for Fiscal Metrics platform.
Covers: auth, MFA, reports, downloads, orders, admin, SEO, search, forms, security.
"""
import io
import os
import re
import time
import pytest
import requests
import pyotp

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://quizzical-dubinsky-12.preview.emergentagent.com").rstrip("/")

# Load admin password from backend .env
def _load_admin_pw():
    env_path = "/app/backend/.env"
    with open(env_path) as f:
        for line in f:
            if line.startswith("ADMIN_PASSWORD"):
                return line.split("=", 1)[1].strip().strip('"')
    return ""

ADMIN_EMAIL = "admin@fiscalmetrics.example"
ADMIN_PASSWORD = _load_admin_pw()
DEMO_EMAIL = "reader@fiscalmetrics.example"
DEMO_PASSWORD = "Reader@Demo2026"


@pytest.fixture()
def api():
    # Fresh session per test to avoid cookie pollution across tests in same worker
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def demo_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Demo login failed: {r.status_code} {r.text}")
    return s


@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return s


# ---------------- Health & Basic ----------------
class TestHealth:
    def test_health(self, api):
        r = api.get(f"{BASE_URL}/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

    def test_reports_list_at_least_12(self, api):
        r = api.get(f"{BASE_URL}/api/reports?limit=50")
        assert r.status_code == 200
        data = r.json()
        assert "items" in data
        assert len(data["items"]) >= 12

    def test_reports_filter_year_empty(self, api):
        # regression: year filter empty should not 422
        r = api.get(f"{BASE_URL}/api/reports?year=")
        assert r.status_code == 200

    def test_research_areas(self, api):
        r = api.get(f"{BASE_URL}/api/research-areas")
        assert r.status_code == 200
        assert len(r.json()) >= 8

    def test_articles_listing(self, api):
        r = api.get(f"{BASE_URL}/api/articles")
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert len(items) >= 3

    def test_public_settings(self, api):
        r = api.get(f"{BASE_URL}/api/settings/public")
        assert r.status_code == 200


# ---------------- Auth ----------------
class TestAuth:
    def test_demo_login_ok(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("email") == DEMO_EMAIL
        # verify no sensitive fields leaked
        assert "password_hash" not in data
        assert "_id" not in data
        # httpOnly cookie set
        assert "access_token" in r.cookies

    def test_login_invalid(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": "wrongpass!!"})
        assert r.status_code == 401

    def test_me_requires_auth(self, api):
        r = api.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code in (401, 403)

    def test_me_authenticated(self, demo_session):
        r = demo_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == DEMO_EMAIL

    def test_forgot_password_neutral_response(self, api):
        r1 = api.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": DEMO_EMAIL})
        r2 = api.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": "nobody-xyz@example.com"})
        # Note: rate limited to 5/hour - may return 429. Accept 200 or 429.
        if r1.status_code == 200 and r2.status_code == 200:
            assert r1.json() == r2.json(), "Neutral response required to prevent enumeration"
        else:
            assert r1.status_code in (200, 429)
            assert r2.status_code in (200, 429)

    def test_register_new_user_then_delete(self, api):
        import uuid
        email = f"TEST_{uuid.uuid4().hex[:8]}@example.com"
        r = api.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User", "email": email, "password": "TestPass@2026"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == email.lower()
        assert "password_hash" not in data


# ---------------- Reports & Detail ----------------
class TestReports:
    def test_free_report_detail(self, api):
        r = api.get(f"{BASE_URL}/api/reports/gst-portal-glitch-report-2026")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["slug"] == "gst-portal-glitch-report-2026"
        assert "key_findings" in data or "executive_summary" in data

    def test_report_search_filter(self, api):
        r = api.get(f"{BASE_URL}/api/reports?q=tax&sort=newest&limit=10")
        assert r.status_code == 200

    def test_report_access_type_filter(self, api):
        r = api.get(f"{BASE_URL}/api/reports?access_type=premium")
        assert r.status_code == 200
        for item in r.json().get("items", []):
            assert item.get("access_type") == "premium"


# ---------------- Downloads (free + premium) ----------------
class TestDownloads:
    def test_free_download_unauthenticated_gate(self, api):
        # account_required free report requires login
        r = api.post(f"{BASE_URL}/api/reports/gst-portal-glitch-report-2026/download-link", json={})
        # can be 401 (needs sign-in) or 404 (no pdf configured). Both are non-file responses.
        assert r.status_code in (401, 404)

    def test_free_download_authenticated(self, demo_session):
        r = demo_session.post(f"{BASE_URL}/api/reports/gst-portal-glitch-report-2026/download-link", json={})
        # Should succeed OR return 404 if no PDF attached
        if r.status_code == 200:
            data = r.json()
            assert "download_url" in data
            assert data["download_url"].startswith("/api/downloads/signed/")
        else:
            assert r.status_code == 404

    def test_premium_download_without_purchase_denied(self, demo_session, api):
        # Find a premium report
        r = api.get(f"{BASE_URL}/api/reports?access_type=premium&limit=1")
        items = r.json().get("items", [])
        if not items:
            pytest.skip("No premium reports")
        slug = items[0]["slug"]
        r2 = demo_session.post(f"{BASE_URL}/api/reports/{slug}/download-link", json={})
        assert r2.status_code in (403, 404), f"expected 403/404, got {r2.status_code}: {r2.text}"

    def test_premium_download_unauth_denied(self, api):
        r = api.get(f"{BASE_URL}/api/reports?access_type=premium&limit=1")
        items = r.json().get("items", [])
        if not items:
            pytest.skip("No premium reports")
        slug = items[0]["slug"]
        r2 = api.post(f"{BASE_URL}/api/reports/{slug}/download-link", json={})
        assert r2.status_code in (401, 404)

    def test_invalid_signed_token(self, api):
        r = api.get(f"{BASE_URL}/api/downloads/signed/deadbeefinvalid")
        assert r.status_code in (403, 404)


# ---------------- Orders (Razorpay) ----------------
class TestOrders:
    def test_create_order_requires_auth(self, api):
        r = api.post(f"{BASE_URL}/api/orders", json={"report_slug": "any"})
        assert r.status_code in (401, 403, 422)

    def test_create_order_for_free_report_rejected(self, demo_session):
        r = demo_session.post(f"{BASE_URL}/api/orders", json={
            "report_slug": "gst-portal-glitch-report-2026",
            "billing_name": "Test", "billing_email": DEMO_EMAIL, "billing_phone": "9999999999",
        })
        assert r.status_code == 400

    def test_create_order_premium(self, demo_session, api):
        r = api.get(f"{BASE_URL}/api/reports?access_type=premium&limit=5")
        items = r.json().get("items", [])
        if not items:
            pytest.skip("No premium reports")
        slug = items[0]["slug"]
        r2 = demo_session.post(f"{BASE_URL}/api/orders", json={
            "report_slug": slug,
            "billing_name": "Test", "billing_email": DEMO_EMAIL, "billing_phone": "9999999999",
        })
        # Should hit Razorpay test API
        if r2.status_code != 200:
            pytest.skip(f"Razorpay order create failed (external): {r2.status_code} {r2.text[:200]}")
        data = r2.json()
        assert "order_id" in data
        assert data["order_id"].startswith("order_")
        assert data["key_id"].startswith("rzp_test_")
        assert data["amount"] > 0

    def test_my_orders_requires_auth(self, api):
        r = api.get(f"{BASE_URL}/api/orders/my")
        assert r.status_code in (401, 403)

    def test_my_orders_authenticated(self, demo_session):
        r = demo_session.get(f"{BASE_URL}/api/orders/my")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---------------- SEO ----------------
class TestSEO:
    def test_robots(self, api):
        r = api.get(f"{BASE_URL}/robots.txt")
        # PUBLIC URL routes non-/api paths to frontend static; backend robots.txt not reachable
        # This is a KNOWN ingress limitation - flag as issue
        if "Disallow: /admin" not in r.text:
            pytest.fail(
                "CRITICAL SEO BUG: /robots.txt at public URL does NOT serve backend's robots content. "
                "Ingress routes non-/api paths to frontend. Backend robots.txt is unreachable externally."
            )

    def test_sitemap_index(self, api):
        r = api.get(f"{BASE_URL}/sitemap.xml")
        if "sitemap-pages.xml" not in r.text:
            pytest.fail(
                "CRITICAL SEO BUG: /sitemap.xml at public URL returns frontend HTML, not backend XML. "
                "Ingress routes non-/api paths to frontend, so sitemap is completely inaccessible."
            )

    def test_sitemap_reports(self, api):
        r = api.get(f"{BASE_URL}/sitemap-reports.xml")
        if "<urlset" not in r.text:
            pytest.fail("CRITICAL: /sitemap-reports.xml not reachable at public URL (returns frontend HTML)")


# ---------------- Search ----------------
class TestSearch:
    def test_search_valid(self, api):
        r = api.get(f"{BASE_URL}/api/search?q=tax")
        assert r.status_code == 200
        data = r.json()
        # Should have at least some structure
        assert isinstance(data, dict)

    def test_search_empty(self, api):
        r = api.get(f"{BASE_URL}/api/search?q=zzzxyznonexistentquerystring")
        assert r.status_code == 200


# ---------------- Forms ----------------
class TestForms:
    def test_contact(self, api):
        r = api.post(f"{BASE_URL}/api/contact", json={
            "name": "Tester", "email": "TEST_contact@example.com",
            "subject": "Query", "message": "Hello there",
        })
        # rate limited 5/hour; accept 200 or 429
        assert r.status_code in (200, 429), r.text

    def test_contact_honeypot(self, api):
        r = api.post(f"{BASE_URL}/api/contact", json={
            "name": "Bot", "email": "TEST_hp@example.com",
            "subject": "spam", "message": "spam", "honeypot": "bot-filled",
        })
        assert r.status_code in (400, 429)

    def test_newsletter_missing_consent(self, api):
        r = api.post(f"{BASE_URL}/api/newsletter/subscribe", json={
            "email": "TEST_news@example.com", "name": "Test", "consent": False,
        })
        assert r.status_code in (400, 429)

    def test_enterprise_enquiry(self, api):
        r = api.post(f"{BASE_URL}/api/enterprise-enquiry", json={
            "name": "Ent Test", "email": "TEST_ent@example.com", "company": "ACME",
            "phone": "9999999999", "report_slug": "", "requirement": "Custom research",
        })
        assert r.status_code in (200, 429)


# ---------------- Admin ----------------
class TestAdmin:
    def test_admin_login_ok(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["role"] in ("super_admin", "admin", "editor")

    def test_admin_dashboard_stats(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/dashboard")
        assert r.status_code == 200

    def test_admin_users_requires_admin(self, api):
        r = api.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code in (401, 403)

    def test_demo_user_cannot_access_admin(self, demo_session):
        r = demo_session.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 403

    def test_admin_users_list(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_audit_logs(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/audit-logs")
        assert r.status_code == 200

    def test_admin_reports_list(self, admin_session):
        # Admin uses public /api/reports with include_drafts flag
        r = admin_session.get(f"{BASE_URL}/api/reports?include_drafts=true&limit=50")
        assert r.status_code == 200


# ---------------- Media upload security ----------------
class TestMediaSecurity:
    def _multipart(self, session, filename, content, content_type):
        # remove JSON content-type for multipart
        s = requests.Session()
        s.cookies = session.cookies
        files = {"file": (filename, content, content_type)}
        return s.post(f"{BASE_URL}/api/media/upload", files=files)

    def test_reject_php_disguised_as_jpg(self, admin_session):
        r = self._multipart(admin_session, "malware.php.jpg", b"<?php echo 'pwn'; ?>", "image/jpeg")
        assert r.status_code == 400, f"expected 400, got {r.status_code}: {r.text}"

    def test_reject_exe(self, admin_session):
        r = self._multipart(admin_session, "malware.exe", b"MZ\x90\x00\x03", "application/octet-stream")
        assert r.status_code == 400

    def test_reject_fake_pdf(self, admin_session):
        r = self._multipart(admin_session, "fake.pdf", b"NOT-A-PDF", "application/pdf")
        assert r.status_code == 400

    def test_reject_unauthenticated_upload(self, api):
        s = requests.Session()
        files = {"file": ("t.jpg", b"data", "image/jpeg")}
        r = s.post(f"{BASE_URL}/api/media/upload", files=files)
        assert r.status_code in (401, 403)


# ---------------- Unauthorized access / IDOR ----------------
class TestSecurity:
    def test_admin_endpoints_denied_for_demo(self, demo_session):
        for path in ["/api/admin/users", "/api/admin/audit-logs",
                     "/api/admin/dashboard", "/api/admin/orders"]:
            r = demo_session.get(f"{BASE_URL}{path}")
            assert r.status_code in (401, 403), f"{path} returned {r.status_code}"

    def test_admin_endpoints_denied_anonymous(self, api):
        for path in ["/api/admin/users", "/api/admin/dashboard", "/api/admin/audit-logs"]:
            r = api.get(f"{BASE_URL}{path}")
            assert r.status_code in (401, 403)

    def test_security_headers(self, api):
        r = api.get(f"{BASE_URL}/api/health")
        assert r.headers.get("X-Content-Type-Options") == "nosniff"
        assert r.headers.get("X-Frame-Options") == "DENY"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])

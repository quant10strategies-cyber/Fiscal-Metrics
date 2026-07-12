# Fiscal Metrics — Product Requirements & Status Document

## Original Problem Statement
Build a complete, production-ready, institutional-grade research publishing platform "Fiscal Metrics" — public frontend, admin CMS for Reports & Insight Articles, free/paid report access via Razorpay, protected premium PDF downloads, SEO/sitemaps, role-based access, security hardening (MFA, rate limiting, input validation), analytics fields, custom domain support, backup docs, GitHub. Design must be institutional (Moody's/S&P Global/McKinsey quality bar) using ONLY light-grey (#F3F3F0)/white/black (#111111)/institutional red (#C8102E), Playfair Display serif. Exact hero copy mandated verbatim. Full spec covers 48 numbered sections (see original user message for verbatim requirements).

## Architecture
- **Backend**: FastAPI (Python), MongoDB (motor async driver), UUID string IDs (no raw ObjectId ever returned).
- **Frontend**: React (CRA), react-router-dom, Tailwind, shadcn/ui, react-helmet-async for per-page SEO tags, sonner toasts.
- **Auth**: JWT access (30 min) + refresh (7 day) tokens in httpOnly, SameSite=Lax cookies. bcrypt password hashing. TOTP MFA (pyotp) with recovery codes for admin-tier accounts.
- **Payments**: Razorpay (test mode). Server creates order, verifies signature + independently fetches payment status, grants entitlement, webhook handler is idempotent (stores event IDs).
- **Protected downloads**: HMAC-signed, short-lived (5 min), single-report-scoped tokens via `/api/downloads/signed/{token}`; entitlement re-verified at token-generation AND at file-serve time (defense in depth).
- **Rate limiting**: slowapi on login, register, forgot-password, order-create, payment-verify, download-link, newsletter, contact, enterprise-enquiry.
- **SEO**: Dynamic sitemap index + 5 sub-sitemaps + robots.txt served by backend at root paths, reverse-proxied from CRA dev server via `src/setupProxy.js` (http-proxy-middleware) so they resolve at the public root URL.
- **RBAC**: 9 roles (super_admin, admin, editor, reviewer, author, finance_manager, support_manager, analyst, user) enforced server-side via FastAPI dependencies; no client-side-only checks.

## Core Requirements (Static)
See original problem statement (48 sections) for the complete binding specification — colour system, typography, navigation, all page inventories, CMS field lists, security controls, SEO requirements, testing/acceptance criteria.

## What's Been Implemented (as of 2026-07-12)
- Public site: Homepage (exact hero copy, featured report, 12 latest reports, 8 research areas, research-in-numbers, 6 latest insights, methodology, enterprise CTA, newsletter, footer), Research library with search/filters/sort/pagination, Report detail (access-aware CTAs), Insights list + detail with related-report banner, Research Areas + detail, Data & Indices, Team + Author detail, Enterprise enquiry form, Newsletter page, Contact, Global Search, Pricing, all legal/institutional pages (CMS-editable), 404.
- Auth: Register, Email verification, Login (+MFA step-up), Forgot/Reset password, Logout, session cookies.
- User account: Profile, Download Library (purchased + free), Saved Reports, Order History, Billing/GSTIN, password change, MFA info.
- Payments: Razorpay order creation/verification, webhook handler (payment.captured/failed/refund), entitlements, order statuses.
- Admin CMS: Dashboard (live stats), Reports CRUD (full field set: pricing, access type, key findings, headline stats, TOC, methodology, media uploads, display controls, SEO, workflow status incl. scheduled), Insight Articles CRUD (sanitized HTML body via bleach), Research Areas & Authors, Media Library with upload validation (extension allowlist, magic-byte/PIL verification, double-extension rejection, size limits, random filenames), Orders & Entitlements view, Users & Roles (super_admin only role changes), Pages (legal content CMS), Security (MFA setup/enable/disable, audit log viewer), Site Settings (branding/logos, contact, research-in-numbers, integrations placeholders for GA4/GSC/Bing/Clarity/Meta Pixel/LinkedIn — all disabled by default), Subscribers & Enquiries.
- Security: bcrypt hashing, JWT httpOnly cookies, TOTP MFA w/ recovery codes, rate limiting on sensitive endpoints, server-side Pydantic validation with `extra="forbid"` (rejects unexpected fields), security headers middleware (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy), CORS allowlist via env, audit logging (logins, role changes, price changes, PDF replacements, MFA changes, settings changes), no hardcoded secrets (.env + .env.example).
- Seed data: 8 research areas, 12 demonstration reports (mixed free/premium/members/enterprise), 3 insight articles, all legal pages, site settings — all clearly marked "Demonstration content — replace before publication."

## Fixed During Build/Testing (2026-07-12, this session)
- FULL TECHNICAL SEO AUDIT: sitemap/robots fixes, bot-facing dynamic rendering (prerender.py + setupProxy.js bot middleware) for true 200/404/301 status codes and OG/JSON-LD to non-JS crawlers, admin SEO override fields (meta_title/canonical_url/og_image etc.) now actually consumed by ReportDetail/InsightDetail, Article+BreadcrumbList+Organization+WebSite JSON-LD, GA4/GTM/GSC/Bing/Clarity/Meta-Pixel/LinkedIn-Insight script injection (TrackingScripts.jsx — previously dead admin fields), 301 redirect-on-slug-change (previous_slugs tracking), crawlable pagination (Research.jsx Link fix), lazy-loaded card images, X-Robots-Tag on protected downloads/invoices. CRITICAL BUG FOUND & FIXED: editing any EXISTING report/article via Admin CMS returned 422 (payload leaked DB-only fields like id/view_count/created_at into the extra="forbid" Pydantic model) — this had been broken since the CMS was built and blocked ALL content edits, only creation worked. ALSO FIXED: duplicate `<meta name="description">` tag (static index.html placeholder "A product of emergent.sh" was never cleaned up by react-helmet-async and won as the first/canonical tag, silently defeating every page's real SEO description) — removed the static placeholder. Verified via testing agent (iteration_8): 17/17 pytest + full Playwright regression, zero bugs, all state restored cleanly.
- Added "Follow us" company social links: new Admin Settings "Social Media" section (X Profile URL, LinkedIn Company Page URL) reusing the existing `social_links` dict field on `SiteSettingsIn`/`public_settings.py`. Footer now renders conditional X/LinkedIn icon links (new tab, `rel="noopener noreferrer"`) to the admin-configured company profiles — distinct from the per-post ShareBar. Verified via testing agent (iteration_7): admin form save/persist, footer href/target/rel correctness, conditional show/hide, no regression to ShareBar.
- Added Share feature (X/Twitter, LinkedIn, Copy Link) to Insight Article and Research Report detail pages only (not listing cards, per user request) — new `ShareBar.jsx` component placed near title/byline. Fixed a pre-existing bug in `SEO.jsx` where `og:image`/`twitter:image` rendered a raw media UUID instead of a working absolute URL (broken link-preview unfurling); now builds `${siteBase}/api/media/file/${id}` and added missing `og:url`. Verified via testing agent (iteration_6): correct placement, working copy-to-clipboard + X/LinkedIn intent URLs, correct absolute SEO meta tags, zero share icons leaked onto listing pages.
- Grey gap between black "Enterprise Research" section and black Footer on homepage — Footer.jsx had `mt-24` pushing it away from preceding content, exposing the page's grey body background as a visible seam. Removed `mt-24`; footer now sits flush against any preceding section. Verified via testing agent (iteration_5): homepage seamless, no regressions on /research, /insights, /pricing, or mobile viewport.
- Admin Settings "Save Settings" threw 422 on every save (not just GST fields) — GET `/api/admin/settings` leaked the raw Mongo `id: "singleton"` field, which the frontend round-tripped back on PUT; `SiteSettingsIn` has `extra="forbid"` and no `id` field, causing rejection. Fixed by excluding `id` from both `find_one()` projections in `/app/backend/routers/admin.py` (GET and PUT-response). Verified via testing agent (iteration_4).
- `/admin/login` returned a 404 (no such React Router route existed; real login page is `/login`). Fixed by adding `<Route path="/admin/login" element={<Navigate to="/login?redirect=/admin" replace />} />` in App.js. Verified via testing agent (iteration_3).
- GST Invoice Generation module verified end-to-end via real Razorpay test payment: PDF generation (ReportLab), tax calc (CGST/SGST vs IGST), invoice numbering (FM/2026-27/NNNNN), auto-email on payment.captured, download endpoints (user + admin), and ownership/RBAC security checks — all passed.
- Root-caused and fixed invoice email delivery failure: `SMTP_PASSWORD` in backend `.env` was a raw Gmail account password (535 auth error); replaced with a proper Gmail App Password. Emails now send successfully.
- Favicon updated: cropped the circular spiral mark out of the uploaded logo PNG (excluding "FISCAL METRICS" text), generated favicon.ico/16x16/32x32/apple-touch-icon, added static `<link rel="icon">` tags to `frontend/public/index.html`, and updated `site_settings.favicon` (served dynamically via Header.jsx) to the same cropped mark — previously it pointed at the full wide logo lockup.

## Fixed During Build/Testing
- 422 on `/api/reports` when year filter was an empty string (now accepts str, parses conditionally).
- 500 on login due to raw ObjectId leaking into `public_user()` response (now stripped).
- `/sitemap.xml` and `/robots.txt` unreachable at public root URL (ingress only forwards `/api/*`) — fixed via `frontend/src/setupProxy.js` reverse-proxying sitemap/robots paths to backend on :8001.
- Admin login now redirects to `/admin` instead of `/account`.

## Known Limitations / Backlog (P1/P2)
- **P0 remaining**: `/robots.txt` is overridden by a platform-level "AI content signals" policy injected ahead of the app on `*.preview.emergentagent.com` domains — this is infrastructure-level, not app code, and is expected to resolve once a custom production domain is connected (per section 37 of spec).
- **P1**: Article rich-text body is currently a plain HTML textarea (sanitized server-side with bleach) rather than a full WYSIWYG editor — functional CMS but not the richest editing UX.
- **P1**: Membership ("Members Only") access type is architected (model field, "Coming Soon" UI) but billing is intentionally NOT activated per spec section 12.
- **P1**: True SSR/SSG is not implemented (CRA is client-rendered); react-helmet-async provides per-page meta tags but initial HTML payload is minimal — recommend Next.js migration or a prerendering layer for stricter Google/Bing crawlability if organic SEO is business-critical.
- **P2**: GitHub push, custom domain DNS binding, and formal security-audit findings table are documentation/ops tasks to complete via the platform's GitHub/Deploy UI (not code) — see Emergent's Save-to-GitHub and Deploy features.
- **P2**: Automated malware scanning for uploads, IndexNow ping integration, image responsive-size/AVIF generation, and full WCAG 2.2 AA audit are not yet implemented.
- **P2**: Backup/recovery is currently MongoDB's default persistence; formal automated daily encrypted backups with 30-day retention need to be configured at the infra layer.

## Test Credentials
See `/app/memory/test_credentials.md` — Super Admin (admin@fiscalmetrics.example) and Demo User (reader@fiscalmetrics.example / Reader@Demo2026). Razorpay Test Mode key rzp_test_TCZldrIqVYHgCj.

## Next Action Items
1. WYSIWYG rich-text editor for CMS (Articles/Reports) — replace raw HTML textarea (P1).
2. Connect custom domain `fiscalmetrics.in` + update `SITE_BASE_URL` env var once DNS is pointed; re-verify sitemap/robots (blocked on user DNS action).
3. Push repository to GitHub via Emergent's "Save to GitHub".
4. GA4/Meta Pixel/Clarity integration fields, automated backups, upload malware scanning, IndexNow, WCAG 2.2 AA audit (P2 backlog).
5. Replace demonstration report/article content with real research before public launch.

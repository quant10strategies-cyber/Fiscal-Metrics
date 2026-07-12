import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field, ConfigDict


def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


ACCESS_TYPES = {"free", "premium", "members", "enterprise"}
REPORT_STATUSES = {"draft", "in_review", "approved", "scheduled", "published", "archived", "unpublished"}
FREE_MODES = {"direct", "email_gated", "account_required"}
ROLES = {"super_admin", "admin", "editor", "reviewer", "author", "finance_manager", "support_manager", "analyst", "user"}


class SEOFields(BaseModel):
    model_config = ConfigDict(extra="forbid")
    meta_title: Optional[str] = Field(default="", max_length=70)
    meta_description: Optional[str] = Field(default="", max_length=160)
    focus_keyword: Optional[str] = Field(default="", max_length=80)
    secondary_keywords: Optional[List[str]] = Field(default_factory=list)
    canonical_url: Optional[str] = Field(default="", max_length=300)
    noindex: bool = False
    nofollow: bool = False
    og_title: Optional[str] = Field(default="", max_length=100)
    og_description: Optional[str] = Field(default="", max_length=200)
    og_image: Optional[str] = ""
    twitter_title: Optional[str] = Field(default="", max_length=100)
    twitter_description: Optional[str] = Field(default="", max_length=200)


class ReportIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=3, max_length=200)
    subtitle: Optional[str] = Field(default="", max_length=300)
    slug: Optional[str] = Field(default="", max_length=200)
    short_excerpt: Optional[str] = Field(default="", max_length=400)
    executive_summary: Optional[str] = ""
    full_description: Optional[str] = ""
    primary_research_area: str
    secondary_research_areas: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    lead_author: Optional[str] = "Fiscal Metrics Research"
    co_authors: List[str] = Field(default_factory=list)
    reviewer: Optional[str] = ""
    publication_date: Optional[str] = ""
    updated_date: Optional[str] = ""
    report_year: Optional[int] = None
    edition: Optional[str] = ""
    version: Optional[str] = "1.0"
    report_number: Optional[str] = ""
    language: Optional[str] = "English"
    geographic_coverage: List[str] = Field(default_factory=list)
    industries: List[str] = Field(default_factory=list)

    access_type: str = Field(default="free")
    regular_price: float = Field(default=0, ge=0, le=1000000)
    sale_price: Optional[float] = Field(default=None, ge=0, le=1000000)
    currency: str = "INR"
    tax_inclusive: bool = True
    personal_licence_text: Optional[str] = ""
    enterprise_licence_text: Optional[str] = ""
    free_download_mode: str = Field(default="direct")
    purchase_cta_text: Optional[str] = "Buy Report"
    download_cta_text: Optional[str] = "Download Free Report"

    key_findings: List[str] = Field(default_factory=list)
    headline_statistics: List[Dict[str, Any]] = Field(default_factory=list)
    table_of_contents: List[str] = Field(default_factory=list)
    methodology: Optional[str] = ""
    survey_sample: Optional[str] = ""
    data_sources: Optional[str] = ""
    limitations: Optional[str] = ""
    disclaimer: Optional[str] = "This report is demonstration content unless independently verified and approved by an authorised editor."
    suggested_citation: Optional[str] = ""
    correction_note: Optional[str] = ""
    version_history: List[Dict[str, Any]] = Field(default_factory=list)
    faqs: List[Dict[str, Any]] = Field(default_factory=list)
    related_reports: List[str] = Field(default_factory=list)
    related_insights: List[str] = Field(default_factory=list)
    previous_slugs: List[str] = Field(default_factory=list)

    cover_image: Optional[str] = ""
    thumbnail_image: Optional[str] = ""
    social_image: Optional[str] = ""
    full_pdf: Optional[str] = ""
    sample_pdf: Optional[str] = ""
    supporting_images: List[str] = Field(default_factory=list)
    dataset_url: Optional[str] = ""
    alt_text: Optional[str] = ""
    caption: Optional[str] = ""
    credit: Optional[str] = ""

    featured: bool = False
    homepage: bool = False
    latest: bool = True
    trending: bool = False
    display_order: int = 0
    hide_from_archive: bool = False
    allow_indexing: bool = True
    allow_pdf_indexing: bool = False
    show_download_count: bool = True
    show_view_count: bool = True

    status: str = Field(default="draft")
    scheduled_publish_at: Optional[str] = ""

    page_count: Optional[int] = None
    file_size_mb: Optional[float] = None

    seo: SEOFields = Field(default_factory=SEOFields)


class ArticleIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=3, max_length=200)
    subtitle: Optional[str] = Field(default="", max_length=300)
    slug: Optional[str] = Field(default="", max_length=200)
    excerpt: Optional[str] = Field(default="", max_length=400)
    body_html: Optional[str] = ""
    research_area: str
    tags: List[str] = Field(default_factory=list)
    author: Optional[str] = "Fiscal Metrics Research"
    reviewer: Optional[str] = ""
    publication_date: Optional[str] = ""
    updated_date: Optional[str] = ""
    reading_time: Optional[int] = 5
    featured_image: Optional[str] = ""
    social_image: Optional[str] = ""
    image_alt_text: Optional[str] = ""
    caption: Optional[str] = ""
    image_credit: Optional[str] = ""
    related_report: Optional[str] = ""
    key_findings: List[str] = Field(default_factory=list)
    sources: List[str] = Field(default_factory=list)
    footnotes: List[str] = Field(default_factory=list)
    methodology_note: Optional[str] = ""
    disclaimer: Optional[str] = "This is demonstration editorial content."
    faqs: List[Dict[str, Any]] = Field(default_factory=list)
    related_articles: List[str] = Field(default_factory=list)
    related_reports: List[str] = Field(default_factory=list)
    previous_slugs: List[str] = Field(default_factory=list)
    status: str = Field(default="draft")
    featured: bool = False
    homepage: bool = False
    display_order: int = 0
    seo: SEOFields = Field(default_factory=SEOFields)


class ResearchAreaIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = Field(default="", max_length=100)
    description: Optional[str] = Field(default="", max_length=500)
    icon: Optional[str] = ""
    display_order: int = 0


class AuthorIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = Field(default="", max_length=100)
    title: Optional[str] = Field(default="", max_length=150)
    bio: Optional[str] = Field(default="", max_length=2000)
    photo: Optional[str] = ""
    email: Optional[str] = ""


class PageIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str
    slug: str
    content_html: str = ""
    seo: SEOFields = Field(default_factory=SEOFields)
    noindex: bool = False


class RegisterIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    mfa_code: Optional[str] = Field(default=None, max_length=10)


class ForgotPasswordIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr


class ResetPasswordIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class ChangePasswordIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class MfaVerifyIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    code: str = Field(min_length=6, max_length=10)


class MfaLoginVerifyIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    temp_token: str
    code: str = Field(min_length=6, max_length=10)


class NewsletterIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    consent: bool
    honeypot: Optional[str] = ""


class ContactIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    subject: str = Field(min_length=1, max_length=200)
    message: str = Field(min_length=1, max_length=3000)
    honeypot: Optional[str] = ""


class EnterpriseIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    company: str = Field(min_length=1, max_length=150)
    phone: Optional[str] = Field(default="", max_length=20)
    report_slug: Optional[str] = ""
    requirement: str = Field(min_length=1, max_length=3000)
    honeypot: Optional[str] = ""


class CreateOrderIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    report_slug: str
    billing_name: Optional[str] = Field(default="", max_length=150)
    billing_email: Optional[EmailStr] = None
    billing_phone: Optional[str] = Field(default="", max_length=20)
    billing_address: Optional[str] = Field(default="", max_length=300)
    billing_country: Optional[str] = Field(default="India", max_length=60)
    billing_state: Optional[str] = Field(default="", max_length=60)
    billing_postal_code: Optional[str] = Field(default="", max_length=20)
    company: Optional[str] = Field(default="", max_length=150)
    gstin: Optional[str] = Field(default="", max_length=20)


class VerifyPaymentIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class UpdateUserRoleIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: str


class SiteSettingsIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    site_name: Optional[str] = None
    tagline: Optional[str] = None
    legal_entity_name: Optional[str] = None
    logo_header: Optional[str] = None
    logo_mobile: Optional[str] = None
    logo_footer: Optional[str] = None
    logo_dark: Optional[str] = None
    favicon: Optional[str] = None
    social_share_image: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_address: Optional[str] = None
    social_links: Optional[Dict[str, str]] = None
    reports_published: Optional[int] = None
    surveys_completed: Optional[int] = None
    professionals_surveyed: Optional[int] = None
    sectors_covered: Optional[int] = None
    countries_compared: Optional[int] = None
    data_points_analysed: Optional[int] = None
    ga4_id: Optional[str] = None
    gtm_id: Optional[str] = None
    gsc_verification: Optional[str] = None
    bing_verification: Optional[str] = None
    clarity_id: Optional[str] = None
    meta_pixel_id: Optional[str] = None
    meta_pixel_enabled: Optional[bool] = None
    linkedin_insight_id: Optional[str] = None
    linkedin_insight_enabled: Optional[bool] = None
    featured_report_slug: Optional[str] = None
    razorpay_mode: Optional[str] = None
    seller_gstin: Optional[str] = None
    seller_state: Optional[str] = None
    seller_address: Optional[str] = None
    gst_rate: Optional[float] = None

import os
from motor.motor_asyncio import AsyncIOMotorClient

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]


async def create_indexes():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.email_verification_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.reports.create_index("slug", unique=True)
    await db.reports.create_index("id", unique=True)
    await db.reports.create_index([("status", 1), ("publication_date", -1)])
    await db.reports.create_index([("primary_research_area", 1)])
    await db.reports.create_index([("title", "text"), ("short_excerpt", "text"), ("tags", "text")])
    await db.articles.create_index("slug", unique=True)
    await db.articles.create_index("id", unique=True)
    await db.articles.create_index([("status", 1), ("publication_date", -1)])
    await db.research_areas.create_index("slug", unique=True)
    await db.authors.create_index("slug", unique=True)
    await db.orders.create_index("id", unique=True)
    await db.orders.create_index("user_id")
    await db.orders.create_index("razorpay_order_id")
    await db.payments.create_index("id", unique=True)
    await db.webhook_events.create_index("razorpay_event_id", unique=True)
    await db.entitlements.create_index([("user_id", 1), ("report_id", 1)])
    await db.downloads.create_index([("user_id", 1), ("report_id", 1)])
    await db.pages.create_index("slug", unique=True)
    await db.media.create_index("id", unique=True)
    await db.audit_logs.create_index([("created_at", -1)])
    await db.redirects.create_index("from_path", unique=True)
    await db.invoices.create_index("id", unique=True)
    await db.invoices.create_index("order_id", unique=True)
    await db.invoices.create_index("user_id")
    await db.invoices.create_index("invoice_number", unique=True)

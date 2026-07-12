import re
import unicodedata


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^\w\s-]", "", text).strip().lower()
    return re.sub(r"[\s_]+", "-", text)


def effective_status_filter(now_iso: str) -> dict:
    return {"$or": [
        {"status": "published"},
        {"status": "scheduled", "scheduled_publish_at": {"$lte": now_iso, "$ne": ""}},
    ]}

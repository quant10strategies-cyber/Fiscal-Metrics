from database import db
from models import new_id, now_iso


async def log_action(user_id: str, action: str, resource_type: str, resource_id: str, details: dict = None):
    await db.audit_logs.insert_one({
        "id": new_id(),
        "user_id": user_id,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "details": details or {},
        "created_at": now_iso(),
    })

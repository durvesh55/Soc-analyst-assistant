from datetime import datetime
from app.core.database import get_db

async def log_action(user_id: str, username: str, action: str, resource_type: str, resource_id: str = None, details: dict = None):
    db = get_db()
    await db.audit_logs.insert_one({
        "user_id": user_id,
        "username": username,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "details": details or {},
        "timestamp": datetime.utcnow(),
    })

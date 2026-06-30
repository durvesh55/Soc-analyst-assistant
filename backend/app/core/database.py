from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

client: AsyncIOMotorClient = None

async def connect_db():
    global client
    client = AsyncIOMotorClient(settings.MONGO_URL)
    db = client[settings.DB_NAME]
    await db.users.create_index("username", unique=True)
    await db.users.create_index("email", unique=True)
    await db.alerts.create_index("alert_id", unique=True)
    await db.alerts.create_index([("severity", 1), ("status", 1)])
    await db.alerts.create_index("created_at")
    await db.cases.create_index("case_id", unique=True)
    await db.notes.create_index("case_id")
    await db.audit_logs.create_index("timestamp")
    print("✅ MongoDB connected and indexes created")

async def close_db():
    global client
    if client:
        client.close()

def get_db():
    return client[settings.DB_NAME]

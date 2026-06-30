from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordRequestForm
from datetime import datetime
import uuid
from app.core.auth import verify_password, get_password_hash, create_access_token, get_current_user
from app.core.database import get_db
from app.models.schemas import UserCreate
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/auth", tags=["Auth"])

def clean(doc):
    if doc:
        doc["_id"] = str(doc["_id"])
    return doc

@router.post("/register", status_code=201)
async def register(data: UserCreate):
    db = get_db()
    if await db.users.find_one({"username": data.username}):
        raise HTTPException(400, "Username already exists")
    if await db.users.find_one({"email": data.email}):
        raise HTTPException(400, "Email already registered")
    doc = {
        "user_id": str(uuid.uuid4()),
        "username": data.username,
        "email": data.email,
        "full_name": data.full_name,
        "hashed_password": get_password_hash(data.password),
        "role": data.role,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "last_login": None,
    }
    await db.users.insert_one(doc)
    return {"message": "Registered successfully", "username": data.username}

@router.post("/login")
async def login(form: OAuth2PasswordRequestForm = Depends()):
    db = get_db()
    user = await db.users.find_one({"username": form.username})
    if not user or not verify_password(form.password, user["hashed_password"]):
        raise HTTPException(401, "Invalid credentials")
    if not user.get("is_active"):
        raise HTTPException(403, "Account disabled")
    await db.users.update_one({"username": form.username}, {"$set": {"last_login": datetime.utcnow()}})
    await log_action(user["user_id"], user["username"], "LOGIN", "auth")
    token = create_access_token({"sub": user["username"], "role": user["role"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "user_id": user["user_id"],
            "username": user["username"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
        }
    }

@router.get("/me")
async def me(current_user: dict = Depends(get_current_user)):
    return {
        "user_id": current_user["user_id"],
        "username": current_user["username"],
        "full_name": current_user["full_name"],
        "email": current_user["email"],
        "role": current_user["role"],
        "last_login": current_user.get("last_login"),
    }

@router.get("/users")
async def list_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    db = get_db()
    users = await db.users.find({}, {"hashed_password": 0, "_id": 0}).to_list(100)
    return users

from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timedelta
from typing import Optional
import uuid
from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.schemas import AlertCreate, AlertUpdate
from app.services.mitre_service import map_to_mitre
from app.services.ai_service import analyze_alert
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

def s(doc):
    if doc: doc["_id"] = str(doc["_id"])
    return doc

@router.post("/", status_code=201)
async def create_alert(data: AlertCreate, u=Depends(get_current_user)):
    db = get_db()
    alert_id = f"ALT-{str(uuid.uuid4())[:8].upper()}"
    mitre = map_to_mitre(data.title, data.description, data.tags)
    doc = {
        "alert_id": alert_id,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "source": data.source,
        "source_ip": data.source_ip,
        "destination_ip": data.destination_ip,
        "affected_assets": data.affected_assets or [],
        "raw_log": data.raw_log,
        "tags": data.tags or [],
        "status": "New",
        "assigned_to": None,
        "mitre_mappings": mitre,
        "ai_analysis": None,
        "created_by": u["username"],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    await db.alerts.insert_one(doc)
    await log_action(u["user_id"], u["username"], "CREATE_ALERT", "alert", alert_id)
    return s(doc)

@router.get("/stats")
async def stats(u=Depends(get_current_user)):
    db = get_db()
    total = await db.alerts.count_documents({})
    by_sev = {s: await db.alerts.count_documents({"severity": s}) for s in ["Critical","High","Medium","Low"]}
    by_status = {s: await db.alerts.count_documents({"status": s}) for s in ["New","Investigating","Contained","Resolved","False Positive"]}
    trend = []
    for i in range(7):
        d0 = datetime.utcnow().replace(hour=0,minute=0,second=0,microsecond=0) - timedelta(days=6-i)
        d1 = d0 + timedelta(days=1)
        cnt = await db.alerts.count_documents({"created_at": {"$gte": d0, "$lt": d1}})
        trend.append({"date": d0.strftime("%m/%d"), "count": cnt})
    return {"total": total, "by_severity": by_sev, "by_status": by_status, "trend": trend}

@router.get("/")
async def list_alerts(severity: Optional[str]=None, status: Optional[str]=None, skip: int=0, limit: int=50, u=Depends(get_current_user)):
    db = get_db()
    q = {}
    if severity: q["severity"] = severity
    if status:   q["status"] = status
    total = await db.alerts.count_documents(q)
    alerts = await db.alerts.find(q).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    for a in alerts: a["_id"] = str(a["_id"])
    return {"total": total, "alerts": alerts}

@router.get("/{alert_id}")
async def get_alert(alert_id: str, u=Depends(get_current_user)):
    db = get_db()
    a = await db.alerts.find_one({"alert_id": alert_id})
    if not a: raise HTTPException(404, "Alert not found")
    return s(a)

@router.patch("/{alert_id}")
async def update_alert(alert_id: str, data: AlertUpdate, u=Depends(get_current_user)):
    db = get_db()
    a = await db.alerts.find_one({"alert_id": alert_id})
    if not a: raise HTTPException(404, "Alert not found")
    upd = {k: v for k,v in data.model_dump().items() if v is not None}
    upd["updated_at"] = datetime.utcnow()
    await db.alerts.update_one({"alert_id": alert_id}, {"$set": upd})
    await log_action(u["user_id"], u["username"], "UPDATE_ALERT", "alert", alert_id)
    return s(await db.alerts.find_one({"alert_id": alert_id}))

@router.post("/{alert_id}/analyze")
async def ai_analyze(alert_id: str, u=Depends(get_current_user)):
    db = get_db()
    a = await db.alerts.find_one({"alert_id": alert_id})
    if not a: raise HTTPException(404, "Alert not found")
    analysis = await analyze_alert(a, a.get("mitre_mappings", []))
    await db.alerts.update_one({"alert_id": alert_id}, {"$set": {"ai_analysis": analysis, "updated_at": datetime.utcnow()}})
    await log_action(u["user_id"], u["username"], "AI_ANALYZE", "alert", alert_id)
    return analysis

@router.delete("/{alert_id}")
async def delete_alert(alert_id: str, u=Depends(get_current_user)):
    if u["role"] not in ["admin","analyst"]: raise HTTPException(403,"Insufficient permissions")
    db = get_db()
    r = await db.alerts.delete_one({"alert_id": alert_id})
    if r.deleted_count == 0: raise HTTPException(404,"Alert not found")
    await log_action(u["user_id"], u["username"], "DELETE_ALERT", "alert", alert_id)
    return {"message": "Deleted"}

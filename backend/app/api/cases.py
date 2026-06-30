from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from typing import Optional
import uuid
from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.schemas import CaseCreate, CaseUpdate, NoteCreate
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/cases", tags=["Cases"])

def s(doc):
    if doc: doc["_id"] = str(doc["_id"])
    return doc

@router.post("/", status_code=201)
async def create_case(data: CaseCreate, u=Depends(get_current_user)):
    db = get_db()
    case_id = f"CASE-{str(uuid.uuid4())[:8].upper()}"
    doc = {
        "case_id": case_id,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "Open",
        "alert_ids": data.alert_ids or [],
        "assigned_to": data.assigned_to,
        "created_by": u["username"],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "closed_at": None,
        "timeline": [{"timestamp": datetime.utcnow(), "action": "Case created", "actor": u["username"]}],
    }
    await db.cases.insert_one(doc)
    await log_action(u["user_id"], u["username"], "CREATE_CASE", "case", case_id)
    return s(doc)

@router.get("/stats")
async def case_stats(u=Depends(get_current_user)):
    db = get_db()
    total = await db.cases.count_documents({})
    by_status = {st: await db.cases.count_documents({"status": st}) for st in ["Open","In Progress","Closed","Escalated"]}
    by_sev    = {sv: await db.cases.count_documents({"severity": sv}) for sv in ["Critical","High","Medium","Low"]}
    return {"total": total, "by_status": by_status, "by_severity": by_sev}

@router.get("/")
async def list_cases(status: Optional[str]=None, severity: Optional[str]=None, skip: int=0, limit: int=50, u=Depends(get_current_user)):
    db = get_db()
    q = {}
    if status:   q["status"] = status
    if severity: q["severity"] = severity
    total = await db.cases.count_documents(q)
    cases = await db.cases.find(q).sort("created_at",-1).skip(skip).limit(limit).to_list(limit)
    for c in cases: c["_id"] = str(c["_id"])
    return {"total": total, "cases": cases}

@router.get("/{case_id}")
async def get_case(case_id: str, u=Depends(get_current_user)):
    db = get_db()
    c = await db.cases.find_one({"case_id": case_id})
    if not c: raise HTTPException(404,"Case not found")
    return s(c)

@router.patch("/{case_id}")
async def update_case(case_id: str, data: CaseUpdate, u=Depends(get_current_user)):
    db = get_db()
    c = await db.cases.find_one({"case_id": case_id})
    if not c: raise HTTPException(404,"Case not found")
    upd = {k: v for k,v in data.model_dump().items() if v is not None}
    upd["updated_at"] = datetime.utcnow()
    if data.status == "Closed": upd["closed_at"] = datetime.utcnow()
    tl = {"timestamp": datetime.utcnow(), "action": f"Updated: {', '.join(upd.keys())}", "actor": u["username"]}
    await db.cases.update_one({"case_id": case_id}, {"$set": upd, "$push": {"timeline": tl}})
    await log_action(u["user_id"], u["username"], "UPDATE_CASE", "case", case_id)
    return s(await db.cases.find_one({"case_id": case_id}))

@router.post("/{case_id}/alerts/{alert_id}")
async def link_alert(case_id: str, alert_id: str, u=Depends(get_current_user)):
    db = get_db()
    if not await db.cases.find_one({"case_id": case_id}): raise HTTPException(404,"Case not found")
    if not await db.alerts.find_one({"alert_id": alert_id}): raise HTTPException(404,"Alert not found")
    tl = {"timestamp": datetime.utcnow(), "action": f"Alert {alert_id} linked", "actor": u["username"]}
    await db.cases.update_one({"case_id": case_id}, {"$addToSet": {"alert_ids": alert_id}, "$push": {"timeline": tl}, "$set": {"updated_at": datetime.utcnow()}})
    return {"message": f"Alert {alert_id} linked to {case_id}"}

@router.post("/{case_id}/notes", status_code=201)
async def add_note(case_id: str, data: NoteCreate, u=Depends(get_current_user)):
    db = get_db()
    if not await db.cases.find_one({"case_id": case_id}): raise HTTPException(404,"Case not found")
    note_id = str(uuid.uuid4())
    doc = {
        "note_id": note_id, "case_id": case_id,
        "content": data.content, "note_type": data.note_type,
        "author": u["username"], "created_at": datetime.utcnow(),
    }
    await db.notes.insert_one(doc)
    tl = {"timestamp": datetime.utcnow(), "action": f"Note added ({data.note_type})", "actor": u["username"]}
    await db.cases.update_one({"case_id": case_id}, {"$push": {"timeline": tl}, "$set": {"updated_at": datetime.utcnow()}})
    await log_action(u["user_id"], u["username"], "ADD_NOTE", "note", case_id)
    doc["_id"] = str(doc["_id"])
    return doc

@router.get("/{case_id}/notes")
async def get_notes(case_id: str, u=Depends(get_current_user)):
    db = get_db()
    notes = await db.notes.find({"case_id": case_id}).sort("created_at",-1).to_list(100)
    for n in notes: n["_id"] = str(n["_id"])
    return notes

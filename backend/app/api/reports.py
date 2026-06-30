from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import Response
from datetime import datetime
import uuid
from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.schemas import ReportCreate
from app.services.ai_service import generate_report_narrative
from app.services.pdf_service import generate_pdf
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.post("/")
async def create_report(data: ReportCreate, u=Depends(get_current_user)):
    db = get_db()
    case = await db.cases.find_one({"case_id": data.case_id})
    if not case: raise HTTPException(404,"Case not found")

    alerts = await db.alerts.find({"alert_id": {"$in": case.get("alert_ids",[])}}).to_list(50) if case.get("alert_ids") else []
    notes  = await db.notes.find({"case_id": data.case_id}).sort("created_at",1).to_list(50)

    seen, mitre = set(), []
    for a in alerts:
        for m in a.get("mitre_mappings",[]):
            if m["technique_id"] not in seen:
                mitre.append(m); seen.add(m["technique_id"])

    report_id = f"RPT-{str(uuid.uuid4())[:8].upper()}"
    narrative = await generate_report_narrative(case, alerts, notes, mitre)
    pdf_bytes = generate_pdf(case, alerts, notes, mitre, narrative)

    await db.reports.insert_one({
        "report_id": report_id, "title": data.title,
        "case_id": data.case_id, "report_type": data.report_type,
        "narrative": narrative, "alert_count": len(alerts),
        "note_count": len(notes), "created_by": u["username"],
        "created_at": datetime.utcnow(), "pdf_size": len(pdf_bytes),
    })
    await log_action(u["user_id"], u["username"], "CREATE_REPORT", "report", report_id)
    return Response(content=pdf_bytes, media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{report_id}.pdf"', "X-Report-ID": report_id})

@router.get("/")
async def list_reports(u=Depends(get_current_user)):
    db = get_db()
    reports = await db.reports.find({}, {"narrative":0}).sort("created_at",-1).to_list(50)
    for r in reports: r["_id"] = str(r["_id"])
    return reports

@router.get("/audit-logs")
async def audit_logs(skip: int=0, limit: int=100, u=Depends(get_current_user)):
    if u["role"] != "admin": raise HTTPException(403,"Admin only")
    db = get_db()
    logs = await db.audit_logs.find({}).sort("timestamp",-1).skip(skip).limit(limit).to_list(limit)
    for l in logs: l["_id"] = str(l["_id"])
    return logs

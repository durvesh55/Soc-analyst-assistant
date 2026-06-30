from fastapi import APIRouter, Depends
from datetime import datetime, timedelta
from app.core.auth import get_current_user
from app.core.database import get_db
from app.services.ai_service import get_threat_summary

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/overview")
async def overview(u=Depends(get_current_user)):
    db = get_db()

    total_alerts   = await db.alerts.count_documents({})
    open_cases     = await db.cases.count_documents({"status": {"$in":["Open","In Progress"]}})
    critical_alerts= await db.alerts.count_documents({"severity":"Critical","status":{"$nin":["Resolved","False Positive"]}})
    new_alerts     = await db.alerts.count_documents({"status":"New"})
    last_24h       = await db.alerts.count_documents({"created_at":{"$gte": datetime.utcnow()-timedelta(hours=24)}})

    sev_dist = [{"name": s, "value": await db.alerts.count_documents({"severity":s})} for s in ["Critical","High","Medium","Low"]]
    status_dist = [{"name": s, "value": await db.alerts.count_documents({"status":s})} for s in ["New","Investigating","Contained","Resolved","False Positive"]]

    trend = []
    for i in range(7):
        d0 = datetime.utcnow().replace(hour=0,minute=0,second=0,microsecond=0) - timedelta(days=6-i)
        d1 = d0 + timedelta(days=1)
        trend.append({"date": d0.strftime("%m/%d"), "alerts": await db.alerts.count_documents({"created_at":{"$gte":d0,"$lt":d1}})})

    recent_alerts = await db.alerts.find({}).sort("created_at",-1).limit(5).to_list(5)
    for a in recent_alerts: a["_id"] = str(a["_id"])
    recent_cases = await db.cases.find({}).sort("created_at",-1).limit(5).to_list(5)
    for c in recent_cases: c["_id"] = str(c["_id"])

    top_sources = await db.alerts.aggregate([{"$group":{"_id":"$source","count":{"$sum":1}}},{"$sort":{"count":-1}},{"$limit":5}]).to_list(5)
    top_sources = [{"source":x["_id"],"count":x["count"]} for x in top_sources if x["_id"]]

    mitre_tactics = await db.alerts.aggregate([{"$unwind":"$mitre_mappings"},{"$group":{"_id":"$mitre_mappings.tactic_name","count":{"$sum":1}}},{"$sort":{"count":-1}},{"$limit":8}]).to_list(8)
    mitre_tactics = [{"tactic":x["_id"],"count":x["count"]} for x in mitre_tactics if x["_id"]]

    return {
        "stats": {"total_alerts":total_alerts,"open_cases":open_cases,"critical_alerts":critical_alerts,"new_alerts":new_alerts,"last_24h":last_24h},
        "severity_distribution": sev_dist,
        "status_distribution": status_dist,
        "alert_trend": trend,
        "recent_alerts": recent_alerts,
        "recent_cases": recent_cases,
        "top_sources": top_sources,
        "mitre_tactics": mitre_tactics,
    }

@router.get("/threat-summary")
async def threat_summary(u=Depends(get_current_user)):
    db = get_db()
    alerts = await db.alerts.find({"status":{"$nin":["Resolved","False Positive"]}}).to_list(100)
    summary = await get_threat_summary(alerts)
    return {"summary": summary}

import anthropic
import json
from app.core.config import settings

def get_client():
    return anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

async def analyze_alert(alert: dict, mitre: list) -> dict:
    client = get_client()
    mitre_text = "\n".join([f"- {m['technique_id']} {m['technique_name']} ({m['tactic_name']})" for m in mitre]) or "None mapped."
    prompt = f"""You are an expert SOC analyst. Analyze this security alert.

ALERT:
Title: {alert.get('title')}
Severity: {alert.get('severity')}
Source: {alert.get('source')}
Source IP: {alert.get('source_ip','Unknown')}
Destination IP: {alert.get('destination_ip','Unknown')}
Description: {alert.get('description')}
Affected Assets: {', '.join(alert.get('affected_assets',[]) or [])}
Tags: {', '.join(alert.get('tags',[]) or [])}

MITRE ATT&CK:
{mitre_text}

Respond ONLY with this exact JSON (no markdown):
{{
  "threat_summary": "2-3 sentence summary",
  "threat_type": "category e.g. Ransomware/APT/Phishing",
  "confidence_score": 85,
  "immediate_actions": ["action1","action2","action3"],
  "containment_steps": ["step1","step2","step3"],
  "remediation_steps": ["step1","step2","step3"],
  "investigation_questions": ["question1","question2","question3"],
  "iocs": ["ioc1","ioc2"],
  "risk_assessment": "business risk summary",
  "false_positive_likelihood": "Low/Medium/High - reason"
}}"""
    msg = client.messages.create(model="claude-sonnet-4-6", max_tokens=1500, messages=[{"role":"user","content":prompt}])
    text = msg.content[0].text.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
    return json.loads(text)

async def generate_report_narrative(case: dict, alerts: list, notes: list, mitre: list) -> str:
    client = get_client()
    alerts_text = "\n".join([f"- [{a.get('severity')}] {a.get('title')}: {a.get('description','')[:150]}" for a in alerts]) or "No alerts."
    notes_text  = "\n".join([f"- [{n.get('note_type')}] {n.get('content','')[:200]}" for n in notes[:10]]) or "No notes."
    mitre_text  = "\n".join([f"- {m['technique_id']} {m['technique_name']} ({m['tactic_name']})" for m in mitre]) or "None."
    prompt = f"""You are a senior SOC analyst. Write a formal incident report.

CASE: {case.get('title')} | Severity: {case.get('severity')} | Status: {case.get('status')}
ALERTS:\n{alerts_text}
NOTES:\n{notes_text}
MITRE:\n{mitre_text}

Write sections: 1. Executive Summary  2. Incident Timeline  3. Technical Analysis  4. Attack Vector  5. Impact Assessment  6. Containment Actions  7. Recommendations  8. Lessons Learned
Be professional and detailed."""
    msg = client.messages.create(model="claude-sonnet-4-6", max_tokens=2000, messages=[{"role":"user","content":prompt}])
    return msg.content[0].text

async def get_threat_summary(alerts: list) -> str:
    if not alerts:
        return "No active threats detected. All systems nominal."
    client = get_client()
    counts = {}
    for a in alerts:
        s = a.get('severity','Unknown')
        counts[s] = counts.get(s,0)+1
    prompt = f"""SOC threat landscape summary. Alert counts: {json.dumps(counts)}. Total: {len(alerts)}.
Write 2-3 sentences executive summary of current threat posture. Be concise and actionable."""
    msg = client.messages.create(model="claude-sonnet-4-6", max_tokens=300, messages=[{"role":"user","content":prompt}])
    return msg.content[0].text

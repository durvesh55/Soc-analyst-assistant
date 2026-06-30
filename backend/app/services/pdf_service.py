from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, white, black
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from io import BytesIO
from datetime import datetime

SEV_COLORS = {
    "Critical": HexColor('#DC2626'),
    "High":     HexColor('#D97706'),
    "Medium":   HexColor('#CA8A04'),
    "Low":      HexColor('#16A34A'),
}

def generate_pdf(case: dict, alerts: list, notes: list, mitre: list, narrative: str) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, rightMargin=0.75*inch, leftMargin=0.75*inch, topMargin=1*inch, bottomMargin=0.75*inch)
    s = getSampleStyleSheet()

    def sty(name, **kw):
        return ParagraphStyle(name, parent=s['Normal'], **kw)

    title_sty = sty('T', fontSize=20, textColor=HexColor('#1E3A5F'), fontName='Helvetica-Bold', spaceAfter=4)
    sub_sty   = sty('S', fontSize=11, textColor=HexColor('#6B7280'), spaceAfter=16)
    h1_sty    = sty('H1', fontSize=13, textColor=HexColor('#1E3A5F'), fontName='Helvetica-Bold', spaceBefore=14, spaceAfter=6)
    body_sty  = sty('B', fontSize=9, textColor=black, spaceAfter=6, leading=14)
    small_sty = sty('Sm', fontSize=8, textColor=HexColor('#6B7280'))
    mono_sty  = sty('M', fontSize=8, textColor=HexColor('#374151'), fontName='Courier', leading=12)

    story = []

    # Header
    story.append(Paragraph("AI SOC ANALYST ASSISTANT", title_sty))
    story.append(Paragraph("Security Incident Report — CONFIDENTIAL", sub_sty))
    story.append(HRFlowable(width="100%", thickness=2, color=HexColor('#1E3A5F')))
    story.append(Spacer(1, 10))

    sev = case.get('severity','Low')
    sev_col = SEV_COLORS.get(sev, HexColor('#6B7280'))
    meta = [
        ['Case ID', case.get('case_id','—'), 'Severity', case.get('severity','—')],
        ['Title',   case.get('title','—')[:60], 'Status', case.get('status','—')],
        ['Assigned', case.get('assigned_to','Unassigned'), 'Created', str(case.get('created_at','—'))[:19]],
        ['Report Date', datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC'), 'Alerts', str(len(alerts))],
    ]
    mt = Table(meta, colWidths=[1.1*inch, 2.6*inch, 1.1*inch, 2.1*inch])
    mt.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(0,-1),HexColor('#EFF6FF')),
        ('BACKGROUND',(2,0),(2,-1),HexColor('#EFF6FF')),
        ('FONTNAME',(0,0),(0,-1),'Helvetica-Bold'),
        ('FONTNAME',(2,0),(2,-1),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),8),
        ('GRID',(0,0),(-1,-1),0.5,HexColor('#D1D5DB')),
        ('TOPPADDING',(0,0),(-1,-1),5),
        ('BOTTOMPADDING',(0,0),(-1,-1),5),
        ('LEFTPADDING',(0,0),(-1,-1),6),
        ('TEXTCOLOR',(3,0),(3,0),sev_col),
        ('FONTNAME',(3,0),(3,0),'Helvetica-Bold'),
    ]))
    story.append(mt)
    story.append(Spacer(1, 14))

    # Narrative
    for line in narrative.split('\n'):
        line = line.strip()
        if not line: story.append(Spacer(1,4)); continue
        if line.startswith('#'): story.append(Paragraph(line.lstrip('#').strip(), h1_sty)); continue
        if len(line) < 60 and line[0].isdigit() and '. ' in line[:4]:
            story.append(Paragraph(line, h1_sty)); continue
        story.append(Paragraph(line, body_sty))

    # Alerts table
    if alerts:
        story.append(Spacer(1,10))
        story.append(Paragraph("Associated Alerts", h1_sty))
        story.append(HRFlowable(width="100%", thickness=1, color=HexColor('#D1D5DB')))
        story.append(Spacer(1,6))
        rows = [['Alert ID','Title','Severity','Source','Status']]
        for a in alerts[:20]:
            rows.append([str(a.get('alert_id',''))[:12], str(a.get('title',''))[:50], a.get('severity',''), a.get('source',''), a.get('status','')])
        at = Table(rows, colWidths=[0.9*inch,2.9*inch,0.8*inch,1.3*inch,1.0*inch])
        atst = [
            ('BACKGROUND',(0,0),(-1,0),HexColor('#1E3A5F')),
            ('TEXTCOLOR',(0,0),(-1,0),white),
            ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
            ('FONTSIZE',(0,0),(-1,-1),8),
            ('GRID',(0,0),(-1,-1),0.5,HexColor('#E5E7EB')),
            ('ROWBACKGROUNDS',(0,1),(-1,-1),[white,HexColor('#F9FAFB')]),
            ('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),
            ('LEFTPADDING',(0,0),(-1,-1),5),
        ]
        for i,a in enumerate(alerts[:20],1):
            col = SEV_COLORS.get(a.get('severity',''),black)
            atst += [('TEXTCOLOR',(2,i),(2,i),col),('FONTNAME',(2,i),(2,i),'Helvetica-Bold')]
        at.setStyle(TableStyle(atst))
        story.append(at)

    # MITRE table
    if mitre:
        story.append(Spacer(1,10))
        story.append(Paragraph("MITRE ATT&CK Techniques", h1_sty))
        story.append(HRFlowable(width="100%", thickness=1, color=HexColor('#D1D5DB')))
        story.append(Spacer(1,6))
        rows = [['ID','Technique','Tactic','Description']]
        for m in mitre:
            rows.append([m.get('technique_id',''), m.get('technique_name',''), m.get('tactic_name',''), m.get('description','')[:70]])
        mt2 = Table(rows, colWidths=[0.9*inch,1.8*inch,1.5*inch,2.75*inch])
        mt2.setStyle(TableStyle([
            ('BACKGROUND',(0,0),(-1,0),HexColor('#5B21B6')),
            ('TEXTCOLOR',(0,0),(-1,0),white),
            ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
            ('FONTSIZE',(0,0),(-1,-1),8),
            ('GRID',(0,0),(-1,-1),0.5,HexColor('#E5E7EB')),
            ('ROWBACKGROUNDS',(0,1),(-1,-1),[white,HexColor('#F5F3FF')]),
            ('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),
            ('LEFTPADDING',(0,0),(-1,-1),5),
        ]))
        story.append(mt2)

    # Notes
    if notes:
        story.append(Spacer(1,10))
        story.append(Paragraph("Investigation Notes", h1_sty))
        story.append(HRFlowable(width="100%", thickness=1, color=HexColor('#D1D5DB')))
        story.append(Spacer(1,6))
        NOTE_C = {'observation':'#2563EB','action':'#D97706','evidence':'#7C3AED','recommendation':'#16A34A'}
        for n in notes[:15]:
            nc = NOTE_C.get(n.get('note_type','observation'),'#6B7280')
            story.append(Paragraph(f"[{n.get('note_type','').upper()}] {n.get('author','')} · {str(n.get('created_at',''))[:19]}", small_sty))
            story.append(Paragraph(n.get('content',''), body_sty))
            story.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#E5E7EB')))

    story.append(Spacer(1,20))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor('#D1D5DB')))
    story.append(Paragraph(f"CONFIDENTIAL · AI SOC Analyst Assistant · Generated {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')} · Authorized Personnel Only",
        ParagraphStyle('foot', fontSize=7, textColor=HexColor('#9CA3AF'), alignment=1)))

    doc.build(story)
    return buf.getvalue()

import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  Shield, AlertTriangle, FileText, Activity, LogOut, Bell,
  Search, Plus, X, Eye, Download, RefreshCw, Cpu, Target,
  ArrowRight, Send, Loader, Lock, Users, CheckCircle,
  Clock, Database, ChevronDown, Filter, Zap
} from "lucide-react";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const API = "http://localhost:8000";

const SEV = {
  Critical: { color: "#EF4444", bg: "#EF444415", border: "#EF444440" },
  High:     { color: "#F97316", bg: "#F9731615", border: "#F9731640" },
  Medium:   { color: "#EAB308", bg: "#EAB30815", border: "#EAB30840" },
  Low:      { color: "#22C55E", bg: "#22C55E15", border: "#22C55E40" },
};
const STA = {
  New:           { color: "#38BDF8" }, Investigating: { color: "#F97316" },
  Contained:     { color: "#A78BFA" }, Resolved:      { color: "#22C55E" },
  "False Positive":{ color: "#6B7280" },
  Open:          { color: "#38BDF8" }, "In Progress": { color: "#F97316" },
  Closed:        { color: "#6B7280" }, Escalated:     { color: "#EF4444" },
};
const CHART_COLORS = ["#EF4444","#F97316","#EAB308","#22C55E","#38BDF8","#A78BFA","#F472B6"];

// ─── API HELPER ──────────────────────────────────────────────────────────────
async function apiFetch(path, opts = {}, token = null) {
  const headers = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await fetch(`${API}${path}`, { ...opts, headers: { ...headers, ...opts.headers } });
  if (!res.ok) {
    const e = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(e.detail || "Request failed");
  }
  return res;
}

// ─── PRIMITIVE UI ─────────────────────────────────────────────────────────────
function Spinner({ size = 20, color = "#38BDF8" }) {
  return <Loader size={size} color={color} className="spin" style={{ animation: "spin 1s linear infinite" }} />;
}

function Badge({ text, type = "severity" }) {
  const cfg = type === "severity" ? SEV[text] : STA[text];
  if (!cfg) return <span style={{ color: "#6B7280", fontSize: 11 }}>{text}</span>;
  return (
    <span style={{
      padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: 0.3,
      color: cfg.color, background: cfg.bg || `${cfg.color}15`,
      border: `1px solid ${cfg.border || cfg.color + "40"}`,
      display: "inline-flex", alignItems: "center", whiteSpace: "nowrap",
    }}>{text}</span>
  );
}

function Btn({ children, variant = "primary", icon: Icon, loading, small, style: sx, ...props }) {
  const V = {
    primary: { background: "#38BDF8", color: "#0D1117", border: "none" },
    danger:  { background: "#EF4444", color: "#fff",    border: "none" },
    ghost:   { background: "transparent", color: "#8B949E", border: "1px solid #30363D" },
    success: { background: "#22C55E", color: "#fff",    border: "none" },
    purple:  { background: "#7C3AED", color: "#fff",    border: "none" },
    dark:    { background: "#21262D", color: "#C9D1D9", border: "1px solid #30363D" },
  };
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      style={{
        display: "inline-flex", alignItems: "center", gap: 7,
        padding: small ? "6px 12px" : "9px 16px",
        borderRadius: 8, cursor: loading ? "wait" : "pointer",
        fontSize: small ? 12 : 13, fontWeight: 700,
        opacity: loading || props.disabled ? 0.6 : 1,
        transition: "opacity .15s, transform .1s",
        ...V[variant], ...sx,
      }}
      onMouseDown={e => { e.currentTarget.style.transform = "scale(0.97)"; }}
      onMouseUp={e => { e.currentTarget.style.transform = ""; }}
    >
      {loading ? <Spinner size={13} color="currentColor" /> : Icon ? <Icon size={13} /> : null}
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", color: "#6B7280", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 5 }}>{label}</label>}
      {children}
    </div>
  );
}

const inputSx = {
  width: "100%", background: "#0D1117", border: "1px solid #30363D", borderRadius: 8,
  padding: "9px 13px", color: "#E6EDF3", fontSize: 13, outline: "none",
};

function Input({ label, ...p }) {
  return (
    <Field label={label}>
      <input {...p} style={{ ...inputSx, ...p.style }}
        onFocus={e => e.target.style.borderColor = "#38BDF8"}
        onBlur={e => e.target.style.borderColor = "#30363D"} />
    </Field>
  );
}

function Textarea({ label, rows = 4, ...p }) {
  return (
    <Field label={label}>
      <textarea {...p} rows={rows} style={{ ...inputSx, resize: "vertical", ...p.style }}
        onFocus={e => e.target.style.borderColor = "#38BDF8"}
        onBlur={e => e.target.style.borderColor = "#30363D"} />
    </Field>
  );
}

function Select({ label, options, ...p }) {
  return (
    <Field label={label}>
      <select {...p} style={{ ...inputSx, cursor: "pointer" }}>
        {options.map(o => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
      </select>
    </Field>
  );
}

function Modal({ title, onClose, children, width = 660 }) {
  useEffect(() => {
    const h = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="fade-in" style={{ background: "#161B22", border: "1px solid #30363D", borderRadius: 16, width: "100%", maxWidth: width, maxHeight: "92vh", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 24px", borderBottom: "1px solid #21262D", flexShrink: 0 }}>
          <h3 style={{ color: "#E6EDF3", fontSize: 15, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", padding: 4, borderRadius: 6 }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24, overflowY: "auto", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}

function Card({ children, style: sx, onClick }) {
  return (
    <div onClick={onClick}
      style={{ background: "#161B22", border: "1px solid #21262D", borderRadius: 12, ...sx }}
      onMouseEnter={e => onClick && (e.currentTarget.style.borderColor = "#38BDF8")}
      onMouseLeave={e => onClick && (e.currentTarget.style.borderColor = "#21262D")}>
      {children}
    </div>
  );
}

function Alert({ type = "error", msg }) {
  const c = type === "error" ? "#EF4444" : "#22C55E";
  return (
    <div style={{ background: `${c}10`, border: `1px solid ${c}40`, borderRadius: 8, padding: "10px 14px", color: c, fontSize: 13, marginBottom: 14 }}>
      {msg}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color = "#38BDF8", onClick }) {
  return (
    <Card onClick={onClick} style={{ padding: "20px 22px", cursor: onClick ? "pointer" : "default", position: "relative", overflow: "hidden", transition: "border-color .2s" }}>
      <div style={{ position: "absolute", top: -20, right: -20, width: 90, height: 90, background: `${color}08`, borderRadius: "50%" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ color: "#6B7280", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, margin: 0 }}>{label}</p>
          <p style={{ color, fontSize: 34, fontWeight: 800, margin: "6px 0 2px", fontFamily: "monospace", lineHeight: 1 }}>{value}</p>
          {sub && <p style={{ color: "#6B7280", fontSize: 12, margin: 0 }}>{sub}</p>}
        </div>
        <div style={{ background: `${color}18`, borderRadius: 10, padding: 10, border: `1px solid ${color}30` }}>
          <Icon size={20} color={color} />
        </div>
      </div>
    </Card>
  );
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [f, setF] = useState({ username:"", password:"", email:"", full_name:"", role:"analyst" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const upd = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  const login = async () => {
    setLoading(true); setErr("");
    try {
      const body = new URLSearchParams({ username: f.username, password: f.password });
      const res = await fetch(`${API}/api/auth/login`, { method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"}, body });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail); }
      const d = await res.json();
      onLogin(d.access_token, d.user);
    } catch(e) { setErr(e.message); }
    setLoading(false);
  };

  const register = async () => {
    setLoading(true); setErr(""); setOk("");
    try {
      await apiFetch("/api/auth/register", { method:"POST", body: JSON.stringify(f) });
      setOk("Account created! Sign in below."); setTab("login");
    } catch(e) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"100vh", background:"#0D1117", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:420 }}>
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <div style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", width:68, height:68, background:"rgba(56,189,248,.12)", borderRadius:18, border:"1px solid rgba(56,189,248,.25)", marginBottom:18 }}>
            <Shield size={34} color="#38BDF8" />
          </div>
          <h1 style={{ color:"#E6EDF3", fontSize:26, fontWeight:900, letterSpacing:-0.5 }}>SOC Analyst</h1>
          <p style={{ color:"#38BDF8", fontSize:11, letterSpacing:3, fontWeight:700, marginTop:4 }}>AI-POWERED SECURITY OPERATIONS</p>
        </div>

        <Card style={{ padding:28 }}>
          <div style={{ display:"flex", background:"#0D1117", borderRadius:8, padding:3, marginBottom:22 }}>
            {["login","register"].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex:1, padding:"8px 0", border:"none", borderRadius:6, cursor:"pointer",
                background: tab===t ? "#38BDF8" : "transparent",
                color: tab===t ? "#0D1117" : "#6B7280", fontWeight:700, fontSize:13,
              }}>{t === "login" ? "Sign In" : "Register"}</button>
            ))}
          </div>

          {err && <Alert msg={err} />}
          {ok  && <Alert type="success" msg={ok} />}

          {tab === "login" ? (
            <>
              <Input label="Username" value={f.username} onChange={upd("username")} placeholder="your_username" onKeyDown={e=>e.key==="Enter"&&login()} />
              <Input label="Password" type="password" value={f.password} onChange={upd("password")} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&login()} />
              <Btn style={{ width:"100%", justifyContent:"center", marginTop:4 }} loading={loading} onClick={login} icon={Lock}>Sign In</Btn>
            </>
          ) : (
            <>
              <Input label="Full Name" value={f.full_name} onChange={upd("full_name")} placeholder="Jane Analyst" />
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Input label="Username" value={f.username} onChange={upd("username")} placeholder="jane_soc" />
                <Select label="Role" value={f.role} onChange={upd("role")} options={[{value:"analyst",label:"Analyst"},{value:"admin",label:"Admin"},{value:"viewer",label:"Viewer"}]} />
              </div>
              <Input label="Email" type="email" value={f.email} onChange={upd("email")} placeholder="jane@company.com" />
              <Input label="Password" type="password" value={f.password} onChange={upd("password")} placeholder="Min 8 characters" />
              <Btn style={{ width:"100%", justifyContent:"center", marginTop:4 }} loading={loading} onClick={register} icon={Users}>Create Account</Btn>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ token, onNav }) {
  const [data, setData]     = useState(null);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        apiFetch("/api/dashboard/overview",{},token),
        apiFetch("/api/dashboard/threat-summary",{},token),
      ]);
      setData(await r1.json());
      setSummary((await r2.json()).summary);
    } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:400 }}><Spinner size={36} /></div>;
  if (!data) return null;

  return (
    <div style={{ animation:"fadeIn .3s ease-out" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
        <div>
          <h2 style={{ color:"#E6EDF3", fontSize:22, fontWeight:800, margin:0 }}>SOC Dashboard</h2>
          <p style={{ color:"#6B7280", fontSize:13, margin:"3px 0 0" }}>Real-time security operations overview</p>
        </div>
        <Btn variant="dark" icon={RefreshCw} onClick={load} small>Refresh</Btn>
      </div>

      {/* AI Banner */}
      {summary && (
        <div style={{ background:"rgba(56,189,248,.06)", border:"1px solid rgba(56,189,248,.2)", borderRadius:12, padding:"16px 20px", marginBottom:22, display:"flex", gap:14, alignItems:"flex-start" }}>
          <div style={{ background:"rgba(56,189,248,.15)", borderRadius:8, padding:8, flexShrink:0 }}><Cpu size={17} color="#38BDF8" /></div>
          <div>
            <p style={{ color:"#38BDF8", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8, margin:"0 0 5px" }}>AI Threat Intelligence</p>
            <p style={{ color:"#C9D1D9", fontSize:13, margin:0, lineHeight:1.65 }}>{summary}</p>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:22 }}>
        <StatCard icon={AlertTriangle} label="Critical Alerts" value={data.stats.critical_alerts} sub="Needs attention" color="#EF4444" onClick={() => onNav("alerts")} />
        <StatCard icon={Bell}          label="New Alerts"      value={data.stats.new_alerts}       sub="Pending triage"  color="#F97316" onClick={() => onNav("alerts")} />
        <StatCard icon={FileText}      label="Open Cases"      value={data.stats.open_cases}       sub="Active investigations" color="#38BDF8" onClick={() => onNav("cases")} />
        <StatCard icon={Activity}      label="Last 24h"        value={data.stats.last_24h}         sub="Alerts ingested" color="#A78BFA" />
      </div>

      {/* Charts Row 1 */}
      <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:14, marginBottom:14 }}>
        <Card style={{ padding:20 }}>
          <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 16px" }}>7-Day Alert Trend</p>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={data.alert_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="date" tick={{ fill:"#6B7280", fontSize:11 }} />
              <YAxis tick={{ fill:"#6B7280", fontSize:11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background:"#161B22", border:"1px solid #30363D", borderRadius:8, color:"#E6EDF3", fontSize:12 }} />
              <Line type="monotone" dataKey="alerts" stroke="#38BDF8" strokeWidth={2} dot={{ fill:"#38BDF8", r:4 }} activeDot={{ r:6 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding:20 }}>
          <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 16px" }}>Severity Split</p>
          <ResponsiveContainer width="100%" height={150}>
            <PieChart>
              <Pie data={data.severity_distribution} cx="50%" cy="50%" outerRadius={65} dataKey="value" label={({name,value}) => value>0 ? name[0] : ""} labelLine={false}>
                {data.severity_distribution.map((e,i) => <Cell key={i} fill={SEV[e.name]?.color || "#6B7280"} />)}
              </Pie>
              <Tooltip contentStyle={{ background:"#161B22", border:"1px solid #30363D", borderRadius:8, color:"#E6EDF3", fontSize:12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, justifyContent:"center", marginTop:8 }}>
            {data.severity_distribution.map(d => (
              <div key={d.name} style={{ display:"flex", alignItems:"center", gap:5 }}>
                <div style={{ width:8, height:8, borderRadius:2, background:SEV[d.name]?.color }} />
                <span style={{ color:"#6B7280", fontSize:11 }}>{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        <Card style={{ padding:20 }}>
          <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 16px" }}>MITRE ATT&CK Tactics</p>
          {data.mitre_tactics.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.mitre_tactics} layout="vertical" margin={{ left:10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis type="number" tick={{ fill:"#6B7280", fontSize:10 }} />
                <YAxis type="category" dataKey="tactic" tick={{ fill:"#6B7280", fontSize:10 }} width={140} />
                <Tooltip contentStyle={{ background:"#161B22", border:"1px solid #30363D", borderRadius:8, color:"#E6EDF3", fontSize:12 }} />
                <Bar dataKey="count" fill="#7C3AED" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{ color:"#6B7280", fontSize:13, textAlign:"center", padding:"30px 0" }}>Ingest alerts to see MITRE ATT&CK data</p>}
        </Card>

        <Card style={{ padding:20 }}>
          <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 12px" }}>Recent Alerts</p>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {data.recent_alerts.length > 0 ? data.recent_alerts.map(a => (
              <div key={a.alert_id} style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 12px", background:"#0D1117", borderRadius:8 }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ color:"#E6EDF3", fontSize:12, fontWeight:600, margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.title}</p>
                  <p style={{ color:"#6B7280", fontSize:11, margin:"1px 0 0" }}>{a.source} · {a.alert_id}</p>
                </div>
                <Badge text={a.severity} />
              </div>
            )) : <p style={{ color:"#6B7280", fontSize:13, textAlign:"center", padding:"20px 0" }}>No alerts yet</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── ALERTS PAGE ──────────────────────────────────────────────────────────────
const DEMO_ALERTS = [
  { title:"Ransomware Detected on WKSTN-042", description:"Multiple file encryption events on workstation. Shadow copies deleted via vssadmin. Process lsass.exe attempting credential dump. PowerShell script execution observed dropping payload.", severity:"Critical", source:"EDR", source_ip:"192.168.1.42", destination_ip:"185.220.101.47", affected_assets:["WKSTN-042","File-Server-01"], tags:["ransomware","powershell","credential","shadow"] },
  { title:"Suspicious Login from TOR Exit Node", description:"Valid account login detected from known TOR exit node IP. Multiple failed attempts followed by successful authentication. Scheduled task created for persistence.", severity:"High", source:"SIEM", source_ip:"5.188.62.123", destination_ip:"10.0.0.50", affected_assets:["auth-server-01"], tags:["login","valid account","persistence","scheduled task"] },
  { title:"Spearphishing Email with Malicious Attachment", description:"Spearphishing attachment detected in corporate email. Document contains macro executing PowerShell download cradle. Command and control communication via HTTP observed.", severity:"High", source:"Email Gateway", source_ip:"203.0.113.100", destination_ip:"10.0.0.5", affected_assets:["user-pc-123"], tags:["phishing","attachment","powershell","c2"] },
  { title:"RDP Lateral Movement to Domain Controller", description:"Unusual RDP connections between internal systems. Remote desktop protocol lateral movement to domain controller detected. Process discovery commands executed.", severity:"High", source:"Network Monitor", source_ip:"10.0.0.45", destination_ip:"10.0.0.1", affected_assets:["DC-01","WKSTN-045"], tags:["rdp","lateral","discovery"] },
  { title:"Mass Data Exfiltration via HTTPS", description:"Large data transfer to external IP over HTTPS. Web protocols used for command and control. Exfiltration over alternative protocol detected. 2.3 GB transferred in 15 minutes.", severity:"Critical", source:"DLP", source_ip:"10.0.0.20", destination_ip:"52.88.194.50", affected_assets:["db-server-01"], tags:["exfil","https","c2"] },
];

function AlertsPage({ token }) {
  const [alerts, setAlerts] = useState([]);
  const [total, setTotal]   = useState(0);
  const [filter, setFilter] = useState({ severity:"", status:"" });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected]     = useState(null);
  const [analyzing, setAnalyzing]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (filter.severity) p.append("severity", filter.severity);
      if (filter.status)   p.append("status",   filter.status);
      const r = await apiFetch(`/api/alerts/?${p}&limit=100`, {}, token);
      const d = await r.json();
      setAlerts(d.alerts); setTotal(d.total);
    } catch {}
    setLoading(false);
  }, [token, filter]);

  useEffect(() => { load(); }, [load]);

  const aiAnalyze = async (id) => {
    setAnalyzing(true);
    try {
      const r = await apiFetch(`/api/alerts/${id}/analyze`, { method:"POST" }, token);
      const analysis = await r.json();
      setSelected(s => ({ ...s, ai_analysis: analysis }));
      load();
    } catch(e) { alert("AI Analysis failed: " + e.message); }
    setAnalyzing(false);
  };

  const setStatus = async (id, status) => {
    await apiFetch(`/api/alerts/${id}`, { method:"PATCH", body: JSON.stringify({ status }) }, token);
    setSelected(s => s ? { ...s, status } : s);
    load();
  };

  const filtered = alerts.filter(a =>
    !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.source.toLowerCase().includes(search.toLowerCase()) || a.alert_id.includes(search.toUpperCase())
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <h2 style={{ color:"#E6EDF3", fontSize:22, fontWeight:800, margin:0 }}>Alert Management</h2>
          <p style={{ color:"#6B7280", fontSize:13, margin:"3px 0 0" }}>{total} total alerts</p>
        </div>
        <Btn icon={Plus} onClick={() => setShowCreate(true)}>Ingest Alert</Btn>
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap", alignItems:"center" }}>
        <div style={{ position:"relative", flex:1, minWidth:200 }}>
          <Search size={13} color="#6B7280" style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)" }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search alerts…"
            style={{ ...inputSx, paddingLeft:32 }} />
        </div>
        {["","Critical","High","Medium","Low"].map(s => (
          <button key={s} onClick={() => setFilter(f => ({ ...f, severity: s }))} style={{
            padding:"7px 13px", borderRadius:7, border:"1px solid", cursor:"pointer", fontSize:12, fontWeight:700, transition:"all .15s",
            borderColor: filter.severity===s ? (SEV[s]?.color||"#38BDF8") : "#30363D",
            background:  filter.severity===s ? `${SEV[s]?.color||"#38BDF8"}18` : "#161B22",
            color:       filter.severity===s ? (SEV[s]?.color||"#38BDF8") : "#6B7280",
          }}>{s || "All"}</button>
        ))}
        <div style={{ width:1, height:24, background:"#30363D" }} />
        {["","New","Investigating","Resolved"].map(s => (
          <button key={s} onClick={() => setFilter(f => ({ ...f, status: s }))} style={{
            padding:"7px 13px", borderRadius:7, border:"1px solid", cursor:"pointer", fontSize:12, fontWeight:700, transition:"all .15s",
            borderColor: filter.status===s ? "#38BDF8" : "#30363D",
            background:  filter.status===s ? "rgba(56,189,248,.15)" : "#161B22",
            color:       filter.status===s ? "#38BDF8" : "#6B7280",
          }}>{s || "All"}</button>
        ))}
      </div>

      <Card style={{ overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ background:"#0D1117" }}>
                {["Alert ID","Title","Severity","Source","Status","MITRE","Created",""].map(h => (
                  <th key={h} style={{ padding:"11px 14px", color:"#6B7280", fontSize:11, fontWeight:700, textAlign:"left", textTransform:"uppercase", letterSpacing:0.5, whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign:"center", padding:50, color:"#6B7280" }}><Spinner /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:"center", padding:50, color:"#6B7280" }}>
                  No alerts found. Click "Ingest Alert" to add your first security alert.
                </td></tr>
              ) : filtered.map(a => (
                <tr key={a.alert_id} style={{ borderTop:"1px solid #21262D", transition:"background .1s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#0D111788"}
                  onMouseLeave={e => e.currentTarget.style.background = ""}>
                  <td style={{ padding:"11px 14px" }}><span style={{ color:"#38BDF8", fontSize:12, fontFamily:"monospace" }}>{a.alert_id}</span></td>
                  <td style={{ padding:"11px 14px", maxWidth:220 }}>
                    <p style={{ color:"#E6EDF3", fontSize:13, fontWeight:600, margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.title}</p>
                    <p style={{ color:"#6B7280", fontSize:11, margin:"1px 0 0" }}>{a.source_ip || "—"} → {a.destination_ip || "—"}</p>
                  </td>
                  <td style={{ padding:"11px 14px" }}><Badge text={a.severity} /></td>
                  <td style={{ padding:"11px 14px", color:"#C9D1D9", fontSize:13 }}>{a.source}</td>
                  <td style={{ padding:"11px 14px" }}><Badge text={a.status} type="status" /></td>
                  <td style={{ padding:"11px 14px" }}>
                    <span style={{ color:"#A78BFA", fontSize:12, fontWeight:700 }}>{(a.mitre_mappings||[]).length}T</span>
                    {a.ai_analysis && <span style={{ color:"#22C55E", fontSize:11, marginLeft:6 }}>✓AI</span>}
                  </td>
                  <td style={{ padding:"11px 14px", color:"#6B7280", fontSize:11, whiteSpace:"nowrap" }}>{new Date(a.created_at).toLocaleDateString()}</td>
                  <td style={{ padding:"11px 14px" }}>
                    <Btn variant="ghost" small onClick={() => setSelected(a)}><Eye size={12}/> View</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {showCreate && <CreateAlertModal token={token} onClose={() => setShowCreate(false)} onDone={() => { setShowCreate(false); load(); }} />}
      {selected && <AlertModal alert={selected} token={token} onClose={() => setSelected(null)} onAnalyze={() => aiAnalyze(selected.alert_id)} analyzing={analyzing} onStatus={s => setStatus(selected.alert_id, s)} />}
    </div>
  );
}

function CreateAlertModal({ token, onClose, onDone }) {
  const [f, setF] = useState({ title:"", description:"", severity:"High", source:"", source_ip:"", destination_ip:"", affected_assets:"", tags:"", raw_log:"" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const upd = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const loadDemo = d => setF({ ...d, affected_assets:(d.affected_assets||[]).join(", "), tags:(d.tags||[]).join(", "), raw_log:`[${new Date().toISOString()}] ${d.title}` });

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      const body = { ...f, affected_assets: f.affected_assets ? f.affected_assets.split(",").map(s=>s.trim()).filter(Boolean) : [], tags: f.tags ? f.tags.split(",").map(s=>s.trim()).filter(Boolean) : [] };
      await apiFetch("/api/alerts/", { method:"POST", body: JSON.stringify(body) }, token);
      onDone();
    } catch(e) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <Modal title="Ingest Security Alert" onClose={onClose} width={720}>
      <div style={{ marginBottom:18 }}>
        <p style={{ color:"#6B7280", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:0.6, margin:"0 0 8px" }}>Quick Load Demo Alert</p>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
          {DEMO_ALERTS.map((d,i) => (
            <button key={i} onClick={() => loadDemo(d)} style={{ padding:"5px 11px", background:"#0D1117", border:"1px solid #30363D", borderRadius:6, color:"#C9D1D9", fontSize:11, cursor:"pointer" }}>
              <span style={{ color:SEV[d.severity]?.color }}>● </span>{d.title.substring(0,28)}…
            </button>
          ))}
        </div>
      </div>

      {err && <Alert msg={err} />}

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 16px" }}>
        <div style={{ gridColumn:"span 2" }}><Input label="Alert Title *" value={f.title} onChange={upd("title")} placeholder="Descriptive alert title" /></div>
        <Select label="Severity *" value={f.severity} onChange={upd("severity")} options={["Critical","High","Medium","Low"].map(s=>({value:s,label:s}))} />
        <Input label="Source Tool *" value={f.source} onChange={upd("source")} placeholder="SIEM, EDR, Firewall…" />
        <Input label="Source IP" value={f.source_ip} onChange={upd("source_ip")} placeholder="192.168.1.1" />
        <Input label="Destination IP" value={f.destination_ip} onChange={upd("destination_ip")} placeholder="10.0.0.1" />
        <div style={{ gridColumn:"span 2" }}><Input label="Affected Assets (comma-separated)" value={f.affected_assets} onChange={upd("affected_assets")} placeholder="server-01, workstation-42" /></div>
        <div style={{ gridColumn:"span 2" }}><Input label="Tags (comma-separated)" value={f.tags} onChange={upd("tags")} placeholder="ransomware, phishing, c2" /></div>
        <div style={{ gridColumn:"span 2" }}><Textarea label="Description *" value={f.description} onChange={upd("description")} placeholder="Detailed description of the security event…" rows={4} /></div>
        <div style={{ gridColumn:"span 2" }}><Textarea label="Raw Log Data (optional)" value={f.raw_log} onChange={upd("raw_log")} placeholder="Paste raw log data here…" rows={2} /></div>
      </div>

      <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:4 }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn loading={loading} onClick={submit} icon={Shield}>Ingest Alert</Btn>
      </div>
    </Modal>
  );
}

function AlertModal({ alert: a, token, onClose, onAnalyze, analyzing, onStatus }) {
  const [data, setData] = useState(a);

  const refresh = async () => {
    try {
      const r = await apiFetch(`/api/alerts/${a.alert_id}`, {}, token);
      setData(await r.json());
    } catch {}
  };

  const handleAnalyze = async () => {
    await onAnalyze();
    await refresh();
  };

  const NOTE_TYPES = { observation:"#38BDF8", action:"#F97316", evidence:"#A78BFA", recommendation:"#22C55E" };

  return (
    <Modal title={`Alert · ${a.alert_id}`} onClose={onClose} width={820}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18, gap:12 }}>
        <div>
          <h3 style={{ color:"#E6EDF3", fontSize:16, fontWeight:700, margin:"0 0 8px" }}>{data.title}</h3>
          <div style={{ display:"flex", gap:8 }}><Badge text={data.severity} /><Badge text={data.status} type="status" /></div>
        </div>
        <div style={{ display:"flex", gap:8, flexShrink:0, flexWrap:"wrap" }}>
          {["Investigating","Contained","Resolved","False Positive"].map(s => (
            <Btn key={s} variant="ghost" small onClick={() => { onStatus(s); setData(d => ({...d, status:s})); }}>{s}</Btn>
          ))}
          {!data.ai_analysis && <Btn icon={Cpu} variant="purple" small loading={analyzing} onClick={handleAnalyze}>AI Analyze</Btn>}
        </div>
      </div>

      {/* Meta grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:18 }}>
        {[["Source",data.source],["Source IP",data.source_ip||"—"],["Dest IP",data.destination_ip||"—"],["Created",new Date(data.created_at).toLocaleString()]].map(([k,v])=>(
          <div key={k} style={{ background:"#0D1117", borderRadius:8, padding:"10px 13px" }}>
            <p style={{ color:"#6B7280", fontSize:10, textTransform:"uppercase", letterSpacing:0.6, margin:"0 0 3px" }}>{k}</p>
            <p style={{ color:"#E6EDF3", fontSize:12, margin:0, fontFamily:"monospace", wordBreak:"break-all" }}>{v}</p>
          </div>
        ))}
      </div>

      {data.affected_assets?.length > 0 && (
        <div style={{ marginBottom:16 }}>
          <p style={{ color:"#6B7280", fontSize:11, fontWeight:700, textTransform:"uppercase", margin:"0 0 7px" }}>Affected Assets</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {data.affected_assets.map(a => <span key={a} style={{ background:"#21262D", color:"#C9D1D9", borderRadius:6, padding:"3px 10px", fontSize:12, fontFamily:"monospace" }}>{a}</span>)}
          </div>
        </div>
      )}

      <p style={{ color:"#C9D1D9", fontSize:13, lineHeight:1.65, marginBottom:18 }}>{data.description}</p>

      {/* MITRE */}
      {data.mitre_mappings?.length > 0 && (
        <div style={{ marginBottom:20 }}>
          <p style={{ color:"#A78BFA", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:0.6, margin:"0 0 10px" }}>⚔ MITRE ATT&CK — {data.mitre_mappings.length} Techniques</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
            {data.mitre_mappings.map(m => (
              <div key={m.technique_id} style={{ background:"rgba(124,58,237,.1)", border:"1px solid rgba(124,58,237,.3)", borderRadius:8, padding:"8px 12px" }}>
                <p style={{ color:"#A78BFA", fontSize:12, fontWeight:700, margin:"0 0 1px" }}>{m.technique_id} · {m.technique_name}</p>
                <p style={{ color:"#6B7280", fontSize:11, margin:0 }}>{m.tactic_name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Analysis */}
      {data.ai_analysis && (
        <div style={{ background:"rgba(56,189,248,.04)", border:"1px solid rgba(56,189,248,.18)", borderRadius:12, padding:20 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <p style={{ color:"#38BDF8", fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8, margin:0 }}>🤖 AI Analysis</p>
            <span style={{ background:"rgba(56,189,248,.15)", color:"#38BDF8", borderRadius:6, padding:"3px 10px", fontSize:11, fontWeight:700 }}>
              Confidence: {data.ai_analysis.confidence_score}% · {data.ai_analysis.threat_type}
            </span>
          </div>
          <p style={{ color:"#C9D1D9", fontSize:13, lineHeight:1.65, marginBottom:18 }}>{data.ai_analysis.threat_summary}</p>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            {[
              ["🚨 Immediate Actions", data.ai_analysis.immediate_actions, "#EF4444"],
              ["🛡 Containment Steps", data.ai_analysis.containment_steps, "#F97316"],
              ["🔧 Remediation",       data.ai_analysis.remediation_steps, "#22C55E"],
              ["🔍 Investigation Q's", data.ai_analysis.investigation_questions, "#A78BFA"],
            ].map(([title,items,color]) => items?.length > 0 && (
              <div key={title}>
                <p style={{ color, fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, margin:"0 0 8px" }}>{title}</p>
                {items.map((item,i) => (
                  <div key={i} style={{ display:"flex", gap:7, marginBottom:5 }}>
                    <span style={{ color, fontSize:12, flexShrink:0, marginTop:1 }}>›</span>
                    <p style={{ color:"#C9D1D9", fontSize:12, margin:0, lineHeight:1.5 }}>{item}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {data.ai_analysis.risk_assessment && (
            <div style={{ marginTop:14, padding:"11px 14px", background:"#0D1117", borderRadius:8 }}>
              <p style={{ color:"#6B7280", fontSize:10, textTransform:"uppercase", letterSpacing:0.6, margin:"0 0 4px" }}>Risk Assessment</p>
              <p style={{ color:"#C9D1D9", fontSize:13, margin:0 }}>{data.ai_analysis.risk_assessment}</p>
            </div>
          )}
          {data.ai_analysis.false_positive_likelihood && (
            <p style={{ color:"#6B7280", fontSize:12, margin:"12px 0 0" }}>False Positive Likelihood: <span style={{ color:"#E6EDF3" }}>{data.ai_analysis.false_positive_likelihood}</span></p>
          )}
        </div>
      )}
    </Modal>
  );
}

// ─── CASES PAGE ───────────────────────────────────────────────────────────────
function CasesPage({ token, user }) {
  const [cases, setCases]     = useState([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected]     = useState(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = filter ? `?status=${filter}` : "";
      const r = await apiFetch(`/api/cases/${p}&limit=100`, {}, token);
      const d = await r.json();
      setCases(d.cases); setTotal(d.total);
    } catch {}
    setLoading(false);
  }, [token, filter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <h2 style={{ color:"#E6EDF3", fontSize:22, fontWeight:800, margin:0 }}>Case Management</h2>
          <p style={{ color:"#6B7280", fontSize:13, margin:"3px 0 0" }}>{total} investigation cases</p>
        </div>
        <Btn icon={Plus} onClick={() => setShowCreate(true)}>New Case</Btn>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:18 }}>
        {["","Open","In Progress","Escalated","Closed"].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding:"7px 14px", borderRadius:7, border:"1px solid", cursor:"pointer", fontSize:12, fontWeight:700,
            borderColor: filter===s ? "#38BDF8" : "#30363D",
            background:  filter===s ? "rgba(56,189,248,.15)" : "#161B22",
            color:       filter===s ? "#38BDF8" : "#6B7280",
          }}>{s || "All"}</button>
        ))}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))", gap:14 }}>
        {loading ? (
          <div style={{ gridColumn:"1/-1", display:"flex", justifyContent:"center", padding:60 }}><Spinner size={32} /></div>
        ) : cases.length === 0 ? (
          <div style={{ gridColumn:"1/-1", textAlign:"center", padding:60 }}>
            <FileText size={52} color="#21262D" style={{ marginBottom:16 }} />
            <p style={{ color:"#6B7280", fontSize:14 }}>No cases yet. Create your first investigation case.</p>
            <Btn icon={Plus} onClick={() => setShowCreate(true)} style={{ marginTop:16 }}>Create Case</Btn>
          </div>
        ) : cases.map(c => (
          <Card key={c.case_id} onClick={() => setSelected(c)} style={{ padding:20, cursor:"pointer", transition:"border-color .2s" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
              <span style={{ color:"#38BDF8", fontSize:11, fontFamily:"monospace" }}>{c.case_id}</span>
              <div style={{ display:"flex", gap:6 }}><Badge text={c.severity}/><Badge text={c.status} type="status"/></div>
            </div>
            <h3 style={{ color:"#E6EDF3", fontSize:14, fontWeight:700, margin:"0 0 8px" }}>{c.title}</h3>
            <p style={{ color:"#6B7280", fontSize:12, margin:"0 0 14px", lineHeight:1.55, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{c.description}</p>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ color:"#6B7280", fontSize:11 }}>{(c.alert_ids||[]).length} alerts · {c.assigned_to || "Unassigned"}</span>
              <span style={{ color:"#6B7280", fontSize:11 }}>{new Date(c.created_at).toLocaleDateString()}</span>
            </div>
          </Card>
        ))}
      </div>

      {showCreate && <CreateCaseModal token={token} onClose={() => setShowCreate(false)} onDone={() => { setShowCreate(false); load(); }} />}
      {selected && <CaseDetailModal c={selected} token={token} user={user} onClose={() => { setSelected(null); load(); }} />}
    </div>
  );
}

function CreateCaseModal({ token, onClose, onDone }) {
  const [f, setF]         = useState({ title:"", description:"", severity:"High", assigned_to:"" });
  const [loading, setL]   = useState(false);
  const [err, setErr]     = useState("");
  const upd = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  const submit = async () => {
    setL(true); setErr("");
    try {
      await apiFetch("/api/cases/", { method:"POST", body:JSON.stringify(f) }, token);
      onDone();
    } catch(e) { setErr(e.message); }
    setL(false);
  };

  return (
    <Modal title="Create Investigation Case" onClose={onClose}>
      {err && <Alert msg={err} />}
      <Input label="Case Title *" value={f.title} onChange={upd("title")} placeholder="Brief descriptive title" />
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Select label="Severity *" value={f.severity} onChange={upd("severity")} options={["Critical","High","Medium","Low"].map(s=>({value:s,label:s}))} />
        <Input label="Assign To (username)" value={f.assigned_to} onChange={upd("assigned_to")} placeholder="analyst_username" />
      </div>
      <Textarea label="Description *" value={f.description} onChange={upd("description")} placeholder="What is being investigated?" rows={4} />
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10 }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn loading={loading} onClick={submit} icon={FileText}>Create Case</Btn>
      </div>
    </Modal>
  );
}

function CaseDetailModal({ c, token, user, onClose }) {
  const [caseData, setCaseData] = useState(c);
  const [notes, setNotes]       = useState([]);
  const [tab, setTab]           = useState("timeline");
  const [noteF, setNoteF]       = useState({ content:"", note_type:"observation" });
  const [addingNote, setAddingNote] = useState(false);
  const [genReport, setGenReport]   = useState(false);
  const [reportTitle, setReportTitle] = useState(`Incident Report — ${c.case_id}`);
  const [alerts, setAlerts]     = useState([]);

  useEffect(() => {
    loadNotes();
    loadAlerts();
  }, []);

  const loadNotes = async () => {
    try { const r = await apiFetch(`/api/cases/${c.case_id}/notes`,{},token); setNotes(await r.json()); } catch {}
  };

  const loadAlerts = async () => {
    try {
      const r = await apiFetch(`/api/alerts/?limit=100`,{},token);
      const d = await r.json();
      setAlerts(d.alerts.filter(a => (caseData.alert_ids||[]).includes(a.alert_id)));
    } catch {}
  };

  const updateStatus = async (status) => {
    await apiFetch(`/api/cases/${c.case_id}`, { method:"PATCH", body:JSON.stringify({ status }) }, token);
    setCaseData(cd => ({ ...cd, status }));
  };

  const addNote = async () => {
    if (!noteF.content.trim()) return;
    setAddingNote(true);
    try {
      await apiFetch(`/api/cases/${c.case_id}/notes`, { method:"POST", body:JSON.stringify(noteF) }, token);
      setNoteF({ content:"", note_type:"observation" });
      loadNotes();
    } catch {}
    setAddingNote(false);
  };

  const downloadReport = async () => {
    setGenReport(true);
    try {
      const r = await apiFetch("/api/reports/", { method:"POST", body:JSON.stringify({ title:reportTitle, case_id:c.case_id, report_type:"incident" }) }, token);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href=url; a.download=`${c.case_id}-report.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch(e) { alert("Report failed: "+e.message); }
    setGenReport(false);
  };

  const NOTE_COLORS = { observation:"#38BDF8", action:"#F97316", evidence:"#A78BFA", recommendation:"#22C55E" };
  const TABS = ["timeline","notes","alerts","report"];

  return (
    <Modal title={`Case · ${c.case_id}`} onClose={onClose} width={880}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16, gap:12 }}>
        <div>
          <h3 style={{ color:"#E6EDF3", fontSize:17, fontWeight:700, margin:"0 0 8px" }}>{caseData.title}</h3>
          <div style={{ display:"flex", gap:7 }}><Badge text={caseData.severity}/><Badge text={caseData.status} type="status"/></div>
        </div>
        <div style={{ display:"flex", gap:7, flexWrap:"wrap", justifyContent:"flex-end" }}>
          {["In Progress","Escalated","Closed"].map(s => <Btn key={s} variant="ghost" small onClick={() => updateStatus(s)}>{s}</Btn>)}
          <Btn icon={Download} variant="success" small loading={genReport} onClick={downloadReport}>PDF Report</Btn>
        </div>
      </div>

      <p style={{ color:"#C9D1D9", fontSize:13, lineHeight:1.65, marginBottom:18 }}>{caseData.description}</p>

      {/* Tabs */}
      <div style={{ display:"flex", gap:2, borderBottom:"1px solid #21262D", marginBottom:20 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding:"8px 16px", border:"none", cursor:"pointer", fontSize:13, fontWeight:700,
            background:"transparent", color: tab===t ? "#38BDF8" : "#6B7280",
            borderBottom: tab===t ? "2px solid #38BDF8" : "2px solid transparent",
            textTransform:"capitalize",
          }}>{t === "notes" ? `Notes (${notes.length})` : t === "alerts" ? `Alerts (${(caseData.alert_ids||[]).length})` : t}</button>
        ))}
      </div>

      {tab === "timeline" && (
        <div style={{ maxHeight:380, overflowY:"auto" }}>
          {[...(caseData.timeline||[])].reverse().map((e,i) => (
            <div key={i} style={{ display:"flex", gap:12, marginBottom:14 }}>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center" }}>
                <div style={{ width:9, height:9, borderRadius:"50%", background:"#38BDF8", flexShrink:0, marginTop:3 }} />
                {i < (caseData.timeline||[]).length-1 && <div style={{ width:1, flex:1, background:"#21262D", margin:"3px 0" }} />}
              </div>
              <div style={{ paddingBottom:4 }}>
                <p style={{ color:"#E6EDF3", fontSize:13, margin:"0 0 2px" }}>{e.action}</p>
                <p style={{ color:"#6B7280", fontSize:11, margin:0 }}>{e.actor} · {new Date(e.timestamp).toLocaleString()}</p>
              </div>
            </div>
          ))}
          {(!caseData.timeline||caseData.timeline.length===0) && <p style={{ color:"#6B7280", textAlign:"center", padding:30 }}>No timeline events yet.</p>}
        </div>
      )}

      {tab === "notes" && (
        <div>
          <div style={{ background:"#0D1117", borderRadius:10, padding:16, marginBottom:18 }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 160px", gap:12, marginBottom:12 }}>
              <Textarea label="Note Content" value={noteF.content} onChange={e => setNoteF(f=>({...f,content:e.target.value}))} placeholder="Enter observation, evidence, or action taken…" rows={3} />
              <Select label="Type" value={noteF.note_type} onChange={e => setNoteF(f=>({...f,note_type:e.target.value}))}
                options={["observation","action","evidence","recommendation"].map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)}))} />
            </div>
            <Btn loading={addingNote} onClick={addNote} icon={Send} small>Add Note</Btn>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10, maxHeight:340, overflowY:"auto" }}>
            {notes.map(n => (
              <div key={n.note_id} style={{ background:"#0D1117", borderLeft:`3px solid ${NOTE_COLORS[n.note_type]||"#6B7280"}`, borderRadius:"0 8px 8px 0", padding:"12px 14px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ color:NOTE_COLORS[n.note_type]||"#6B7280", fontSize:11, fontWeight:700, textTransform:"uppercase" }}>{n.note_type}</span>
                  <span style={{ color:"#6B7280", fontSize:11 }}>{n.author} · {new Date(n.created_at).toLocaleString()}</span>
                </div>
                <p style={{ color:"#C9D1D9", fontSize:13, margin:0, lineHeight:1.6 }}>{n.content}</p>
              </div>
            ))}
            {notes.length===0 && <p style={{ color:"#6B7280", textAlign:"center", padding:30 }}>No notes yet. Add your first investigation note above.</p>}
          </div>
        </div>
      )}

      {tab === "alerts" && (
        <div style={{ maxHeight:420, overflowY:"auto" }}>
          {alerts.length > 0 ? alerts.map(a => (
            <div key={a.alert_id} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#0D1117", borderRadius:8, marginBottom:8 }}>
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ color:"#E6EDF3", fontSize:13, fontWeight:600, margin:"0 0 2px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.title}</p>
                <p style={{ color:"#6B7280", fontSize:11, margin:0, fontFamily:"monospace" }}>{a.alert_id} · {a.source}</p>
              </div>
              <Badge text={a.severity}/><Badge text={a.status} type="status"/>
            </div>
          )) : <p style={{ color:"#6B7280", textAlign:"center", padding:30 }}>No alerts linked to this case.</p>}
        </div>
      )}

      {tab === "report" && (
        <div style={{ textAlign:"center", padding:"30px 20px" }}>
          <div style={{ background:"rgba(34,197,94,.06)", border:"1px solid rgba(34,197,94,.2)", borderRadius:14, padding:36, maxWidth:460, margin:"0 auto" }}>
            <Download size={46} color="#22C55E" style={{ marginBottom:16 }} />
            <h3 style={{ color:"#E6EDF3", margin:"0 0 8px" }}>AI Incident Report</h3>
            <p style={{ color:"#6B7280", fontSize:13, margin:"0 0 22px", lineHeight:1.6 }}>Claude AI will generate a comprehensive incident report with technical analysis, MITRE ATT&CK mapping, timeline, and recommendations — exported as a professional PDF.</p>
            <Input label="Report Title" value={reportTitle} onChange={e => setReportTitle(e.target.value)} />
            <Btn icon={Download} variant="success" loading={genReport} onClick={downloadReport} style={{ width:"100%", justifyContent:"center" }}>
              Generate & Download PDF
            </Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── MITRE PAGE ───────────────────────────────────────────────────────────────
const ALL_TACTICS = [
  {id:"TA0001",name:"Initial Access",     color:"#EF4444"},
  {id:"TA0002",name:"Execution",          color:"#F97316"},
  {id:"TA0003",name:"Persistence",        color:"#F59E0B"},
  {id:"TA0004",name:"Privilege Escalation",color:"#EAB308"},
  {id:"TA0005",name:"Defense Evasion",   color:"#84CC16"},
  {id:"TA0006",name:"Credential Access", color:"#22C55E"},
  {id:"TA0007",name:"Discovery",         color:"#10B981"},
  {id:"TA0008",name:"Lateral Movement",  color:"#06B6D4"},
  {id:"TA0009",name:"Collection",        color:"#38BDF8"},
  {id:"TA0010",name:"Exfiltration",      color:"#818CF8"},
  {id:"TA0011",name:"Command & Control", color:"#A78BFA"},
  {id:"TA0040",name:"Impact",            color:"#E879F9"},
];

function MitrePage({ token }) {
  const [tactics, setTactics] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await apiFetch("/api/dashboard/overview",{},token);
        const d = await r.json();
        const m = {};
        (d.mitre_tactics||[]).forEach(t => { m[t.tactic]=t.count; });
        setTactics(m);
      } catch {}
      setLoading(false);
    })();
  }, [token]);

  const total = Object.values(tactics).reduce((a,b)=>a+b,0);

  return (
    <div>
      <div style={{ marginBottom:24 }}>
        <h2 style={{ color:"#E6EDF3", fontSize:22, fontWeight:800, margin:0 }}>MITRE ATT&CK Framework</h2>
        <p style={{ color:"#6B7280", fontSize:13, margin:"4px 0 0" }}>
          {total > 0 ? `${total} technique detections across ${Object.keys(tactics).length} tactics` : "Ingest alerts to see ATT&CK technique coverage"}
        </p>
      </div>

      {/* Tactic Heatmap */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:28 }}>
        {ALL_TACTICS.map(t => {
          const count = tactics[t.name] || 0;
          const active = count > 0;
          return (
            <div key={t.id} style={{
              background: active ? `${t.color}12` : "#161B22",
              border: `1px solid ${active ? t.color+"50" : "#21262D"}`,
              borderRadius:10, padding:"16px 18px", transition:"all .2s",
              opacity: active ? 1 : 0.5,
            }}>
              <p style={{ color:"#6B7280", fontSize:10, fontFamily:"monospace", margin:"0 0 4px" }}>{t.id}</p>
              <p style={{ color: active ? t.color : "#8B949E", fontSize:13, fontWeight:700, margin:"0 0 8px" }}>{t.name}</p>
              <p style={{ color: active ? t.color : "#6B7280", fontSize:28, fontWeight:900, margin:0, fontFamily:"monospace", lineHeight:1 }}>{count}</p>
              <p style={{ color:"#6B7280", fontSize:11, margin:"2px 0 0" }}>{count===1?"detection":"detections"}</p>
            </div>
          );
        })}
      </div>

      {/* Kill Chain Flow */}
      <Card style={{ padding:24, marginBottom:20 }}>
        <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 18px" }}>Attack Kill Chain</p>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, alignItems:"center" }}>
          {ALL_TACTICS.map((t, i) => {
            const count = tactics[t.name] || 0;
            return (
              <div key={t.id} style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{
                  background: count>0 ? `${t.color}18` : "#0D1117",
                  border: `1px solid ${count>0 ? t.color+"60" : "#30363D"}`,
                  borderRadius:8, padding:"8px 12px", opacity: count>0 ? 1 : 0.4,
                  transition:"all .2s",
                }}>
                  <p style={{ color:count>0 ? t.color : "#6B7280", fontSize:11, fontWeight:700, margin:0, whiteSpace:"nowrap" }}>
                    {count>0 && <span style={{ marginRight:4 }}>●</span>}{t.name}
                    {count>0 && <span style={{ marginLeft:7, background:t.color, color:"#0D1117", borderRadius:4, padding:"1px 6px", fontSize:10 }}>{count}</span>}
                  </p>
                </div>
                {i < ALL_TACTICS.length-1 && <ArrowRight size={13} color="#30363D" />}
              </div>
            );
          })}
        </div>
        {total===0 && <p style={{ color:"#6B7280", fontSize:13, marginTop:16 }}>No techniques detected yet. Ingest security alerts to populate the kill chain.</p>}
      </Card>

      {/* Bar chart */}
      {total > 0 && (
        <Card style={{ padding:20 }}>
          <p style={{ color:"#E6EDF3", fontWeight:700, fontSize:14, margin:"0 0 16px" }}>Technique Frequency by Tactic</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={ALL_TACTICS.map(t=>({name:t.name.length>14?t.name.substring(0,14)+"…":t.name, count:tactics[t.name]||0, color:t.color}))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="name" tick={{ fill:"#6B7280", fontSize:10 }} />
              <YAxis tick={{ fill:"#6B7280", fontSize:10 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background:"#161B22", border:"1px solid #30363D", borderRadius:8, color:"#E6EDF3", fontSize:12 }} />
              <Bar dataKey="count" radius={[4,4,0,0]}>
                {ALL_TACTICS.map((t,i) => <Cell key={i} fill={t.color} opacity={tactics[t.name]>0?1:0.3} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}

// ─── SIDEBAR NAV ──────────────────────────────────────────────────────────────
const NAV = [
  { id:"dashboard", icon:Activity,       label:"Dashboard"      },
  { id:"alerts",    icon:AlertTriangle,  label:"Alerts"         },
  { id:"cases",     icon:FileText,       label:"Cases"          },
  { id:"mitre",     icon:Target,         label:"MITRE ATT&CK"   },
];

// ─── ROOT APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("soc_token"));
  const [user,  setUser]  = useState(() => { try { return JSON.parse(localStorage.getItem("soc_user")); } catch { return null; }});
  const [page,  setPage]  = useState("dashboard");

  const handleLogin = (t, u) => {
    localStorage.setItem("soc_token", t);
    localStorage.setItem("soc_user", JSON.stringify(u));
    setToken(t); setUser(u);
  };
  const handleLogout = () => {
    localStorage.removeItem("soc_token"); localStorage.removeItem("soc_user");
    setToken(null); setUser(null);
  };

  if (!token || !user) return <LoginPage onLogin={handleLogin} />;

  const ROLE_COLOR = { admin:"#EF4444", analyst:"#38BDF8", viewer:"#6B7280" };

  return (
    <div style={{ display:"flex", height:"100vh", background:"#0D1117", overflow:"hidden" }}>
      {/* Sidebar */}
      <div style={{ width:232, background:"#161B22", borderRight:"1px solid #21262D", display:"flex", flexDirection:"column", flexShrink:0 }}>
        {/* Logo */}
        <div style={{ padding:"22px 18px 18px", borderBottom:"1px solid #21262D" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ background:"rgba(56,189,248,.12)", borderRadius:10, padding:9, border:"1px solid rgba(56,189,248,.2)" }}>
              <Shield size={20} color="#38BDF8" />
            </div>
            <div>
              <p style={{ color:"#E6EDF3", fontSize:13, fontWeight:800, margin:0, letterSpacing:-0.2 }}>SOC Analyst</p>
              <p style={{ color:"#38BDF8", fontSize:9, letterSpacing:2, margin:0, fontWeight:700 }}>AI-POWERED</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:"14px 10px" }}>
          {NAV.map(item => (
            <button key={item.id} onClick={() => setPage(item.id)} style={{
              display:"flex", alignItems:"center", gap:11, width:"100%",
              padding:"10px 12px", background: page===item.id ? "rgba(56,189,248,.1)" : "transparent",
              border:"none", borderRadius:8, cursor:"pointer", marginBottom:2,
              borderLeft: page===item.id ? "2px solid #38BDF8" : "2px solid transparent",
              transition:"all .15s",
            }}>
              <item.icon size={15} color={page===item.id ? "#38BDF8" : "#6B7280"} />
              <span style={{ color:page===item.id ? "#38BDF8" : "#6B7280", fontSize:13, fontWeight:page===item.id ? 700 : 500 }}>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding:"14px 10px", borderTop:"1px solid #21262D" }}>
          <div style={{ padding:"10px 12px", background:"#0D1117", borderRadius:8, marginBottom:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:9 }}>
              <div style={{ width:30, height:30, borderRadius:"50%", background:"rgba(56,189,248,.2)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border:"1px solid rgba(56,189,248,.3)" }}>
                <span style={{ color:"#38BDF8", fontSize:12, fontWeight:800 }}>{user.full_name?.[0]?.toUpperCase()}</span>
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ color:"#E6EDF3", fontSize:12, fontWeight:700, margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user.full_name}</p>
                <span style={{ color:ROLE_COLOR[user.role]||"#6B7280", fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>{user.role}</span>
              </div>
            </div>
          </div>
          <button onClick={handleLogout} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"8px 12px", background:"transparent", border:"none", cursor:"pointer", borderRadius:8 }}
            onMouseEnter={e=>e.currentTarget.style.background="#0D1117"}
            onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <LogOut size={13} color="#6B7280" />
            <span style={{ color:"#6B7280", fontSize:12 }}>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main content */}
      <main style={{ flex:1, overflowY:"auto", padding:28 }}>
        {page==="dashboard" && <Dashboard token={token} onNav={setPage} />}
        {page==="alerts"    && <AlertsPage token={token} user={user} />}
        {page==="cases"     && <CasesPage  token={token} user={user} />}
        {page==="mitre"     && <MitrePage  token={token} />}
      </main>
    </div>
  );
}

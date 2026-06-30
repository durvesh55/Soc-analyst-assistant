MITRE_TACTICS = {
    "TA0001": "Initial Access", "TA0002": "Execution", "TA0003": "Persistence",
    "TA0004": "Privilege Escalation", "TA0005": "Defense Evasion", "TA0006": "Credential Access",
    "TA0007": "Discovery", "TA0008": "Lateral Movement", "TA0009": "Collection",
    "TA0010": "Exfiltration", "TA0011": "Command and Control", "TA0040": "Impact",
}

MITRE_TECHNIQUES = {
    "T1566":     {"name": "Phishing",                        "tactic": "TA0001", "desc": "Phishing messages to gain access."},
    "T1566.001": {"name": "Spearphishing Attachment",        "tactic": "TA0001", "desc": "Spearphishing with malicious attachment."},
    "T1566.002": {"name": "Spearphishing Link",              "tactic": "TA0001", "desc": "Spearphishing with malicious link."},
    "T1078":     {"name": "Valid Accounts",                  "tactic": "TA0001", "desc": "Use of valid credentials for access."},
    "T1190":     {"name": "Exploit Public-Facing App",       "tactic": "TA0001", "desc": "Exploiting internet-facing applications."},
    "T1059":     {"name": "Command and Scripting Interpreter","tactic": "TA0002", "desc": "Abuse of command interpreters."},
    "T1059.001": {"name": "PowerShell",                      "tactic": "TA0002", "desc": "Malicious use of PowerShell."},
    "T1059.003": {"name": "Windows Command Shell",           "tactic": "TA0002", "desc": "Abuse of cmd.exe."},
    "T1053":     {"name": "Scheduled Task/Job",              "tactic": "TA0003", "desc": "Task scheduling for persistence."},
    "T1547":     {"name": "Boot/Logon Autostart",            "tactic": "TA0003", "desc": "Autostart mechanisms for persistence."},
    "T1055":     {"name": "Process Injection",               "tactic": "TA0004", "desc": "Code injection into processes."},
    "T1068":     {"name": "Exploit for Privilege Escalation","tactic": "TA0004", "desc": "Exploiting software for elevated privileges."},
    "T1562":     {"name": "Impair Defenses",                 "tactic": "TA0005", "desc": "Disabling security tools."},
    "T1070":     {"name": "Indicator Removal",               "tactic": "TA0005", "desc": "Removing traces of intrusion."},
    "T1110":     {"name": "Brute Force",                     "tactic": "TA0006", "desc": "Password brute forcing attacks."},
    "T1003":     {"name": "OS Credential Dumping",           "tactic": "TA0006", "desc": "Dumping credentials from OS."},
    "T1018":     {"name": "Remote System Discovery",         "tactic": "TA0007", "desc": "Enumerating remote systems."},
    "T1057":     {"name": "Process Discovery",               "tactic": "TA0007", "desc": "Enumerating running processes."},
    "T1021":     {"name": "Remote Services",                 "tactic": "TA0008", "desc": "Using remote services for lateral movement."},
    "T1021.001": {"name": "Remote Desktop Protocol",         "tactic": "TA0008", "desc": "Using RDP for lateral movement."},
    "T1041":     {"name": "Exfiltration Over C2 Channel",    "tactic": "TA0010", "desc": "Data exfil over C2 channel."},
    "T1048":     {"name": "Exfiltration Over Alt Protocol",  "tactic": "TA0010", "desc": "Using alternate protocols for exfil."},
    "T1071":     {"name": "Application Layer Protocol",      "tactic": "TA0011", "desc": "Using standard protocols for C2."},
    "T1071.001": {"name": "Web Protocols",                   "tactic": "TA0011", "desc": "HTTP/HTTPS for C2 communication."},
    "T1486":     {"name": "Data Encrypted for Impact",       "tactic": "TA0040", "desc": "Encrypting data for ransomware."},
    "T1490":     {"name": "Inhibit System Recovery",         "tactic": "TA0040", "desc": "Deleting backups and shadow copies."},
    "T1489":     {"name": "Service Stop",                    "tactic": "TA0040", "desc": "Stopping critical services."},
}

KEYWORD_MAP = {
    "phishing":        ["T1566","T1566.001","T1566.002"],
    "spearphish":      ["T1566.001"],
    "attachment":      ["T1566.001"],
    "email":           ["T1566"],
    "powershell":      ["T1059.001"],
    "cmd":             ["T1059.003"],
    "script":          ["T1059"],
    "brute":           ["T1110"],
    "brute force":     ["T1110"],
    "password":        ["T1110","T1003"],
    "credential":      ["T1003","T1078"],
    "lsass":           ["T1003"],
    "mimikatz":        ["T1003"],
    "rdp":             ["T1021.001"],
    "remote desktop":  ["T1021.001"],
    "ransomware":      ["T1486","T1490","T1489"],
    "encrypt":         ["T1486"],
    "shadow":          ["T1490"],
    "backup":          ["T1490"],
    "inject":          ["T1055"],
    "process inject":  ["T1055"],
    "privilege":       ["T1068","T1055"],
    "lateral":         ["T1021"],
    "discovery":       ["T1018","T1057"],
    "scan":            ["T1018"],
    "exfil":           ["T1041","T1048"],
    "exfiltrat":       ["T1041","T1048"],
    "data transfer":   ["T1041"],
    "c2":              ["T1071"],
    "command and control": ["T1071"],
    "beacon":          ["T1071.001"],
    "http":            ["T1071.001"],
    "https":           ["T1071.001"],
    "persist":         ["T1053","T1547"],
    "scheduled task":  ["T1053"],
    "autostart":       ["T1547"],
    "firewall":        ["T1562"],
    "defense":         ["T1562"],
    "log clear":       ["T1070"],
    "exploit":         ["T1190","T1068"],
    "web shell":       ["T1190"],
    "valid account":   ["T1078"],
    "login":           ["T1078","T1110"],
    "stolen":          ["T1078"],
}

TACTIC_ORDER = list(MITRE_TACTICS.keys())

def map_to_mitre(title: str, description: str, tags: list = None) -> list:
    text = f"{title} {description} {' '.join(tags or [])}".lower()
    matched = set()
    for keyword, techs in KEYWORD_MAP.items():
        if keyword in text:
            matched.update(techs)
    result = []
    for tid in matched:
        t = MITRE_TECHNIQUES.get(tid)
        if t:
            result.append({
                "technique_id": tid,
                "technique_name": t["name"],
                "tactic_id": t["tactic"],
                "tactic_name": MITRE_TACTICS.get(t["tactic"], "Unknown"),
                "description": t["desc"],
            })
    result.sort(key=lambda x: TACTIC_ORDER.index(x["tactic_id"]) if x["tactic_id"] in TACTIC_ORDER else 99)
    return result

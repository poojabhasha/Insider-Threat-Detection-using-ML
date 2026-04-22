"""
backend/app.py
==============
InsiderShield — Flask REST API backend
Simulates the ML inference engine and user/threat management endpoints.

Run:
    pip install flask flask-cors
    python app.py
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from datetime import datetime
import random
import uuid

app = Flask(__name__)
CORS(app)

# ─── In-memory data store (replace with DB in production) ───────────────────

USERS = [
    {"id": 1, "name": "John Doe",   "initials": "JD", "dept": "Engineering", "email": "john.doe@org.com",   "risk": 72, "incidents": 3, "status": "flagged",  "last_active": "just now"},
    {"id": 2, "name": "Sara Patel", "initials": "SP", "dept": "Finance",     "email": "sara.patel@org.com", "risk": 45, "incidents": 1, "status": "active",   "last_active": "5 min ago"},
    {"id": 3, "name": "Mike Rhys",  "initials": "MR", "dept": "HR",          "email": "mike.rhys@org.com",  "risk": 88, "incidents": 7, "status": "flagged",  "last_active": "2 min ago"},
    {"id": 4, "name": "Amy Liu",    "initials": "AL", "dept": "R&D",         "email": "amy.liu@org.com",    "risk": 20, "incidents": 0, "status": "active",   "last_active": "1 hr ago"},
    {"id": 5, "name": "Tom Grant",  "initials": "TG", "dept": "Operations",  "email": "tom.grant@org.com",  "risk": 61, "incidents": 2, "status": "active",   "last_active": "30 min ago"},
]

THREATS = [
    {"id": str(uuid.uuid4()), "user_id": 1, "user": "John Doe",   "dept": "Engineering", "type": "USB Mount",            "sev": "high", "detail": "External drive inserted at workstation",          "model": "Random Forest", "ts": "14:32", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 1, "user": "John Doe",   "dept": "Engineering", "type": "Bulk File Copy",        "sev": "high", "detail": "230 files copied to personal folder in 4 min",   "model": "AdaBoost",      "ts": "14:10", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 1, "user": "John Doe",   "dept": "Engineering", "type": "After-hours login",     "sev": "med",  "detail": "Login detected at 23:55, outside normal hours",   "model": "XGBoost",       "ts": "13:55", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 2, "user": "Sara Patel", "dept": "Finance",     "type": "Email exfiltration",    "sev": "med",  "detail": "14 MB attachment sent to external address",       "model": "SVM",           "ts": "13:20", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 3, "user": "Mike Rhys",  "dept": "HR",          "type": "Privilege escalation",  "sev": "high", "detail": "Attempt to access payroll DB without permission", "model": "Random Forest", "ts": "14:30", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 3, "user": "Mike Rhys",  "dept": "HR",          "type": "Data exfiltration",     "sev": "high", "detail": "1.2 GB downloaded to USB in 3 minutes",          "model": "AdaBoost",      "ts": "12:00", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 3, "user": "Mike Rhys",  "dept": "HR",          "type": "VPN anomaly",           "sev": "med",  "detail": "Login from unusual geo-location (Tor exit node)", "model": "KNN",           "ts": "10:15", "status": "open"},
    {"id": str(uuid.uuid4()), "user_id": 5, "user": "Tom Grant",  "dept": "Operations",  "type": "Unusual print job",     "sev": "med",  "detail": "Confidential doc printed outside business hours", "model": "Naive Bayes",   "ts": "11:00", "status": "open"},
]

ML_MODELS = [
    {"name": "Random Forest", "accuracy": 97.5},
    {"name": "AdaBoost",      "accuracy": 97.5},
    {"name": "XGBoost",       "accuracy": 96.1},
    {"name": "SVM",           "accuracy": 93.4},
    {"name": "KNN",           "accuracy": 91.0},
    {"name": "Naive Bayes",   "accuracy": 89.3},
    {"name": "Decision Tree", "accuracy": 88.7},
    {"name": "Logistic Reg.", "accuracy": 87.2},
]

EVENT_POOL = [
    {"type": "File read",     "path": "/private/salary.xlsx",         "sev": "high"},
    {"type": "Network out",   "path": "185.220.101.x:443",            "sev": "med"},
    {"type": "Print job",     "path": "HR_employee_list.docx",        "sev": "med"},
    {"type": "Email sent",    "path": "external@gmail.com",           "sev": "med"},
    {"type": "Login",         "path": "VPN node US-East",             "sev": "low"},
    {"type": "USB Mount",     "path": "Drive E: (unregistered)",      "sev": "high"},
    {"type": "DB query",      "path": "SELECT * FROM payroll LIMIT 0","sev": "high"},
    {"type": "File copy",     "path": "/docs/ → /tmp/export/",        "sev": "med"},
]

# ─── Auth endpoints ──────────────────────────────────────────────────────────

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    username = data.get("username", "")
    password = data.get("password", "")
    role     = data.get("role", "user")

    if role == "admin" and username == "admin" and password == "admin123":
        return jsonify({"ok": True, "role": "admin", "name": "Administrator"})
    if role == "user" and username == "user" and password == "user123":
        return jsonify({"ok": True, "role": "user",  "name": "John Doe", "user_id": 1})

    return jsonify({"ok": False, "error": "Invalid credentials"}), 401

# ─── User endpoints ──────────────────────────────────────────────────────────

@app.route("/api/users", methods=["GET"])
def get_users():
    return jsonify(USERS)

@app.route("/api/users/<int:uid>", methods=["GET"])
def get_user(uid):
    u = next((x for x in USERS if x["id"] == uid), None)
    if not u:
        return jsonify({"error": "User not found"}), 404
    return jsonify(u)

@app.route("/api/users/<int:uid>/flag", methods=["POST"])
def flag_user(uid):
    u = next((x for x in USERS if x["id"] == uid), None)
    if not u:
        return jsonify({"error": "User not found"}), 404
    u["status"] = "active" if u["status"] == "flagged" else "flagged"
    return jsonify({"ok": True, "status": u["status"]})

# ─── Threat endpoints ────────────────────────────────────────────────────────

@app.route("/api/threats", methods=["GET"])
def get_threats():
    sev  = request.args.get("sev",  "")
    dept = request.args.get("dept", "")
    uid  = request.args.get("user_id", "")
    rows = THREATS
    if sev:  rows = [t for t in rows if t["sev"]  == sev]
    if dept: rows = [t for t in rows if t["dept"] == dept]
    if uid:  rows = [t for t in rows if str(t["user_id"]) == uid]
    return jsonify(rows)

@app.route("/api/threats/<tid>/resolve", methods=["POST"])
def resolve_threat(tid):
    t = next((x for x in THREATS if x["id"] == tid), None)
    if not t:
        return jsonify({"error": "Threat not found"}), 404
    t["status"] = "resolved"
    return jsonify({"ok": True})

@app.route("/api/threats/live", methods=["GET"])
def live_event():
    """Returns a single random simulated live event for polling."""
    ev = random.choice(EVENT_POOL).copy()
    ev["ts"] = datetime.now().strftime("%H:%M:%S")
    ev["user"] = "John Doe"
    ev["id"] = str(uuid.uuid4())
    return jsonify(ev)

# ─── ML / Stats endpoints ────────────────────────────────────────────────────

@app.route("/api/ml/models", methods=["GET"])
def get_models():
    return jsonify(ML_MODELS)

@app.route("/api/stats/org", methods=["GET"])
def org_stats():
    total   = len(USERS)
    avg_risk= round(sum(u["risk"] for u in USERS) / total, 1)
    incidents = sum(u["incidents"] for u in USERS)
    flagged = sum(1 for u in USERS if u["status"] == "flagged")
    return jsonify({
        "total_users":    total,
        "avg_risk":       avg_risk,
        "total_incidents":incidents,
        "flagged_users":  flagged,
    })

@app.route("/api/stats/risk_by_hour", methods=["GET"])
def risk_by_hour():
    """Simulated hourly risk data for charts."""
    hours = [f"{h:02d}:00" for h in range(8, 20)]
    data  = [random.randint(10, 90) for _ in hours]
    return jsonify({"labels": hours, "values": data})

@app.route("/api/stats/dept_incidents", methods=["GET"])
def dept_incidents():
    depts = {}
    for u in USERS:
        depts.setdefault(u["dept"], 0)
        depts[u["dept"]] += u["incidents"]
    return jsonify([{"dept": k, "incidents": v} for k, v in depts.items()])

# ─── Health check ────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "timestamp": datetime.now().isoformat()})

# ─── Serve frontend ──────────────────────────────────────────────────────────

@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def serve_frontend(path):
    return send_from_directory('../frontend', path)

# ─── Run ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("InsiderShield API running at http://localhost:5000")
    app.run(debug=True, port=5000)

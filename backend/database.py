import sqlite3
import json
import asyncio
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).parent / "carbonxchange.db"

def _conn():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn

def init_db():
    conn = _conn()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS monitored_projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_name TEXT NOT NULL,
            registry_id TEXT,
            developer TEXT,
            project_type TEXT,
            claimed_credits REAL,
            latitude REAL,
            longitude REAL,
            country TEXT,
            methodology TEXT,
            document_text TEXT,
            added_at TEXT NOT NULL,
            last_scan_at TEXT,
            latest_score INTEGER,
            latest_verdict TEXT,
            status TEXT DEFAULT 'active'
        );
        CREATE TABLE IF NOT EXISTS scan_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER REFERENCES monitored_projects(id),
            scanned_at TEXT NOT NULL,
            credibility_score INTEGER,
            verdict TEXT,
            red_flags TEXT,
            summary TEXT,
            full_report TEXT,
            layers_run TEXT
        );
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER REFERENCES monitored_projects(id),
            scan_id INTEGER REFERENCES scan_history(id),
            created_at TEXT NOT NULL,
            alert_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            message TEXT NOT NULL,
            acknowledged INTEGER DEFAULT 0
        );
    """)
    conn.close()

def _add_project(data: dict) -> int:
    conn = _conn()
    cur = conn.execute(
        """INSERT INTO monitored_projects
        (project_name, registry_id, developer, project_type, claimed_credits,
         latitude, longitude, country, methodology, document_text, added_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (data.get("project_name"), data.get("registry_id"), data.get("developer"),
         data.get("project_type"), data.get("claimed_credits"),
         data.get("latitude"), data.get("longitude"), data.get("country"),
         data.get("methodology"), data.get("document_text"),
         datetime.utcnow().isoformat())
    )
    pid = cur.lastrowid
    conn.commit()
    conn.close()
    return pid

def _get_all_projects() -> list[dict]:
    conn = _conn()
    rows = conn.execute("""
        SELECT p.*, COUNT(CASE WHEN a.acknowledged = 0 THEN 1 END) as alert_count
        FROM monitored_projects p
        LEFT JOIN alerts a ON a.project_id = p.id
        WHERE p.status = 'active'
        GROUP BY p.id
        ORDER BY alert_count DESC, p.last_scan_at DESC
    """).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def _get_project(project_id: int) -> dict | None:
    conn = _conn()
    row = conn.execute("SELECT * FROM monitored_projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def _save_scan(project_id: int, report: dict, layers_run: list[str]) -> int:
    now = datetime.utcnow().isoformat()
    conn = _conn()
    cur = conn.execute(
        """INSERT INTO scan_history
        (project_id, scanned_at, credibility_score, verdict, red_flags, summary, full_report, layers_run)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (project_id, now, report.get("credibility_score"), report.get("verdict"),
         json.dumps(report.get("red_flags", [])), report.get("summary"),
         json.dumps(report), json.dumps(layers_run))
    )
    scan_id = cur.lastrowid
    conn.execute(
        "UPDATE monitored_projects SET last_scan_at=?, latest_score=?, latest_verdict=? WHERE id=?",
        (now, report.get("credibility_score"), report.get("verdict"), project_id)
    )
    conn.commit()
    conn.close()
    return scan_id

def _get_scan_history(project_id: int) -> list[dict]:
    conn = _conn()
    rows = conn.execute(
        "SELECT id, project_id, scanned_at, credibility_score, verdict, red_flags, summary, layers_run FROM scan_history WHERE project_id = ? ORDER BY scanned_at DESC",
        (project_id,)
    ).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["red_flags"] = json.loads(d["red_flags"]) if d["red_flags"] else []
        d["layers_run"] = json.loads(d["layers_run"]) if d["layers_run"] else []
        result.append(d)
    return result

def _get_scan_detail(scan_id: int) -> dict | None:
    conn = _conn()
    row = conn.execute("SELECT * FROM scan_history WHERE id = ?", (scan_id,)).fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["red_flags"] = json.loads(d["red_flags"]) if d["red_flags"] else []
    d["layers_run"] = json.loads(d["layers_run"]) if d["layers_run"] else []
    d["full_report"] = json.loads(d["full_report"]) if d["full_report"] else None
    return d

def _get_previous_scan(project_id: int) -> dict | None:
    conn = _conn()
    rows = conn.execute(
        "SELECT * FROM scan_history WHERE project_id = ? ORDER BY scanned_at DESC LIMIT 2",
        (project_id,)
    ).fetchall()
    conn.close()
    if len(rows) < 2:
        return None
    d = dict(rows[1])
    d["full_report"] = json.loads(d["full_report"]) if d["full_report"] else None
    return d

def _save_alerts(alert_list: list[dict]):
    if not alert_list:
        return
    conn = _conn()
    for a in alert_list:
        conn.execute(
            "INSERT INTO alerts (project_id, scan_id, created_at, alert_type, severity, message) VALUES (?, ?, ?, ?, ?, ?)",
            (a["project_id"], a["scan_id"], a["created_at"], a["alert_type"], a["severity"], a["message"])
        )
    conn.commit()
    conn.close()

def _get_alerts(project_id: int | None = None, unacknowledged_only: bool = False) -> list[dict]:
    conn = _conn()
    query = """SELECT a.*, p.project_name FROM alerts a
               JOIN monitored_projects p ON p.id = a.project_id WHERE 1=1"""
    params = []
    if project_id:
        query += " AND a.project_id = ?"
        params.append(project_id)
    if unacknowledged_only:
        query += " AND a.acknowledged = 0"
    query += " ORDER BY a.created_at DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def _acknowledge_alert(alert_id: int):
    conn = _conn()
    conn.execute("UPDATE alerts SET acknowledged = 1 WHERE id = ?", (alert_id,))
    conn.commit()
    conn.close()

def _delete_project(project_id: int):
    conn = _conn()
    conn.execute("UPDATE monitored_projects SET status = 'removed' WHERE id = ?", (project_id,))
    conn.commit()
    conn.close()

async def add_project(data): return await asyncio.to_thread(_add_project, data)
async def get_all_projects(): return await asyncio.to_thread(_get_all_projects)
async def get_project(pid): return await asyncio.to_thread(_get_project, pid)
async def save_scan(pid, report, layers): return await asyncio.to_thread(_save_scan, pid, report, layers)
async def get_scan_history(pid): return await asyncio.to_thread(_get_scan_history, pid)
async def get_scan_detail(sid): return await asyncio.to_thread(_get_scan_detail, sid)
async def get_previous_scan(pid): return await asyncio.to_thread(_get_previous_scan, pid)
async def save_alerts(alerts): return await asyncio.to_thread(_save_alerts, alerts)
async def get_alerts(pid=None, unack=False): return await asyncio.to_thread(_get_alerts, pid, unack)
async def acknowledge_alert(aid): return await asyncio.to_thread(_acknowledge_alert, aid)
async def delete_project(pid): return await asyncio.to_thread(_delete_project, pid)

def _init_listings_table():
    conn = _conn()
    conn.execute("""CREATE TABLE IF NOT EXISTS user_listings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        developer TEXT,
        type TEXT,
        registry TEXT,
        registry_id TEXT,
        vintage INTEGER,
        country TEXT DEFAULT 'India',
        region TEXT,
        price_per_ton REAL,
        available REAL,
        total_issued REAL,
        methodology TEXT,
        rating TEXT DEFAULT 'B+',
        latitude REAL,
        longitude REAL,
        description TEXT,
        cobenefits TEXT,
        image TEXT,
        project_start TEXT,
        crediting_period TEXT,
        seller_name TEXT,
        seller_email TEXT,
        status TEXT DEFAULT 'pending',
        created_at TEXT NOT NULL,
        verified_score INTEGER
    )""")
    conn.commit()
    conn.close()

def _create_listing(data: dict) -> int:
    _init_listings_table()
    conn = _conn()
    cur = conn.execute(
        """INSERT INTO user_listings
        (name, developer, type, registry, registry_id, vintage, country, region,
         price_per_ton, available, total_issued, methodology, latitude, longitude,
         description, cobenefits, project_start, crediting_period,
         seller_name, seller_email, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (data.get("name"), data.get("developer"), data.get("type"), data.get("registry"),
         data.get("registry_id"), data.get("vintage"), data.get("country", "India"),
         data.get("region"), data.get("price_per_ton"), data.get("available"),
         data.get("total_issued"), data.get("methodology"),
         data.get("latitude"), data.get("longitude"), data.get("description"),
         json.dumps(data.get("cobenefits", [])), data.get("project_start"),
         data.get("crediting_period"), data.get("seller_name"), data.get("seller_email"),
         datetime.utcnow().isoformat())
    )
    lid = cur.lastrowid
    conn.commit()
    conn.close()
    return lid

def _get_user_listings(status: str = None) -> list[dict]:
    _init_listings_table()
    conn = _conn()
    query = "SELECT * FROM user_listings"
    params = []
    if status:
        query += " WHERE status = ?"
        params.append(status)
    query += " ORDER BY created_at DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["cobenefits"] = json.loads(d["cobenefits"]) if d["cobenefits"] else []
        d["user_listed"] = True
        result.append(d)
    return result

def _get_user_listing(listing_id: int) -> dict | None:
    _init_listings_table()
    conn = _conn()
    row = conn.execute("SELECT * FROM user_listings WHERE id = ?", (listing_id,)).fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["cobenefits"] = json.loads(d["cobenefits"]) if d["cobenefits"] else []
    d["user_listed"] = True
    return d

def _update_listing_status(listing_id: int, status: str, score: int = None):
    conn = _conn()
    if score is not None:
        conn.execute("UPDATE user_listings SET status = ?, verified_score = ? WHERE id = ?", (status, score, listing_id))
    else:
        conn.execute("UPDATE user_listings SET status = ? WHERE id = ?", (status, listing_id))
    conn.commit()
    conn.close()

def _delete_listing(listing_id: int):
    conn = _conn()
    conn.execute("DELETE FROM user_listings WHERE id = ?", (listing_id,))
    conn.commit()
    conn.close()

async def create_listing(data): return await asyncio.to_thread(_create_listing, data)
async def get_user_listings(status=None): return await asyncio.to_thread(_get_user_listings, status)
async def get_user_listing(lid): return await asyncio.to_thread(_get_user_listing, lid)
async def update_listing_status(lid, status, score=None): return await asyncio.to_thread(_update_listing_status, lid, status, score)
async def delete_listing(lid): return await asyncio.to_thread(_delete_listing, lid)

def _log_verification(registry_id: str, project_name: str, claimed_credits: float, buyer: str = "anonymous"):
    conn = _conn()
    conn.execute("CREATE TABLE IF NOT EXISTS verification_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, registry_id TEXT, project_name TEXT, claimed_credits REAL, buyer TEXT, verified_at TEXT)")
    conn.execute("INSERT INTO verification_ledger (registry_id, project_name, claimed_credits, buyer, verified_at) VALUES (?, ?, ?, ?, ?)",
        (registry_id, project_name, claimed_credits, buyer, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

def _check_double_counting(registry_id: str, registered_credits: float) -> dict | None:
    conn = _conn()
    conn.execute("CREATE TABLE IF NOT EXISTS verification_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, registry_id TEXT, project_name TEXT, claimed_credits REAL, buyer TEXT, verified_at TEXT)")
    rows = conn.execute("SELECT SUM(claimed_credits) as total, COUNT(*) as count FROM verification_ledger WHERE registry_id = ?", (registry_id,)).fetchone()
    conn.close()
    if not rows or not rows["total"]:
        return None
    total_claimed = rows["total"]
    claim_count = rows["count"]
    if registered_credits > 0 and total_claimed > registered_credits * 1.1:
        return {
            "risk": True,
            "total_claimed": total_claimed,
            "registered": registered_credits,
            "claim_count": claim_count,
            "message": f"Double-counting risk: {claim_count} verifications claimed {total_claimed:,.0f} tCO2e total, but only {registered_credits:,.0f} registered"
        }
    return None

async def log_verification(rid, name, credits, buyer="anonymous"): return await asyncio.to_thread(_log_verification, rid, name, credits, buyer)
async def check_double_counting(rid, reg_credits): return await asyncio.to_thread(_check_double_counting, rid, reg_credits)

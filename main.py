"""
main.py
-------
The FastAPI application. This file:
  1. Defines the 4 required API endpoints (create, list, get one, update).
  2. Serves the frontend (plain HTML/JS/CSS) so the whole thing
     runs as a single deployable app - no separate frontend hosting needed.

STAND-OUT FEATURE ADDED: "priority" field (Low / Medium / High).
Why: a real support team handling hundreds of tickets/day needs a way
to triage what to look at first - a flat list sorted by date alone
doesn't tell you what's urgent. Trade-off: slightly bigger schema/UI,
but it's the single highest-leverage addition for a team drowning in
tickets, and it stays true to "keep the schema simple."
"""

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import os
import uuid

from database import init_db, get_connection

app = FastAPI(title="Datastraw Support CRM")

# ---------------------------------------------------------------------------
# Startup: make sure tables exist
# ---------------------------------------------------------------------------
@app.on_event("startup")
def on_startup():
    init_db()


# ---------------------------------------------------------------------------
# Request/response models (Pydantic validates incoming JSON automatically)
# ---------------------------------------------------------------------------
class TicketCreate(BaseModel):
    customer_name: str
    customer_email: str
    subject: str
    description: str
    priority: Optional[str] = "Medium"


class TicketUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    priority: Optional[str] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def generate_ticket_id(cur) -> str:
    """Generate a ticket ID like TKT-001, TKT-002, ... based on row count."""
    cur.execute("SELECT COUNT(*) as c FROM tickets")
    count = cur.fetchone()["c"] + 1
    return f"TKT-{count:03d}"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# API ENDPOINTS
# ---------------------------------------------------------------------------

@app.post("/api/tickets")
def create_ticket(payload: TicketCreate):
    """Create a new support ticket."""
    conn = get_connection()
    cur = conn.cursor()

    ticket_id = generate_ticket_id(cur)
    timestamp = now_iso()

    cur.execute(
        """
        INSERT INTO tickets
            (ticket_id, customer_name, customer_email, subject, description,
             status, priority, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'Open', ?, ?, ?)
        """,
        (
            ticket_id,
            payload.customer_name,
            payload.customer_email,
            payload.subject,
            payload.description,
            payload.priority or "Medium",
            timestamp,
            timestamp,
        ),
    )
    conn.commit()
    conn.close()

    return {"ticket_id": ticket_id, "created_at": timestamp}


@app.get("/api/tickets")
def list_tickets(status: Optional[str] = None, search: Optional[str] = None):
    """List tickets, optionally filtered by status and/or a search string.

    Search checks name, ticket_id, email, and description (per spec).
    """
    conn = get_connection()
    cur = conn.cursor()

    query = "SELECT ticket_id, customer_name, subject, status, priority, created_at FROM tickets WHERE 1=1"
    params = []

    if status:
        query += " AND status = ?"
        params.append(status)

    if search:
        query += """ AND (
            customer_name LIKE ? OR
            ticket_id LIKE ? OR
            customer_email LIKE ? OR
            description LIKE ?
        )"""
        like = f"%{search}%"
        params.extend([like, like, like, like])

    query += " ORDER BY created_at DESC"

    cur.execute(query, params)
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


@app.get("/api/tickets/{ticket_id}")
def get_ticket(ticket_id: str):
    """Get full details for one ticket, including its notes."""
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM tickets WHERE ticket_id = ?", (ticket_id,))
    ticket = cur.fetchone()

    if not ticket:
        conn.close()
        raise HTTPException(status_code=404, detail="Ticket not found")

    cur.execute(
        "SELECT note_text, created_at FROM notes WHERE ticket_id = ? ORDER BY created_at DESC",
        (ticket_id,),
    )
    notes = [dict(n) for n in cur.fetchall()]
    conn.close()

    result = dict(ticket)
    result["notes"] = notes
    return result


@app.put("/api/tickets/{ticket_id}")
def update_ticket(ticket_id: str, payload: TicketUpdate):
    """Update a ticket's status/priority and optionally add a note."""
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM tickets WHERE ticket_id = ?", (ticket_id,))
    existing = cur.fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Ticket not found")

    timestamp = now_iso()

    new_status = payload.status or existing["status"]
    new_priority = payload.priority or existing["priority"]

    cur.execute(
        "UPDATE tickets SET status = ?, priority = ?, updated_at = ? WHERE ticket_id = ?",
        (new_status, new_priority, timestamp, ticket_id),
    )

    if payload.notes:
        cur.execute(
            "INSERT INTO notes (ticket_id, note_text, created_at) VALUES (?, ?, ?)",
            (ticket_id, payload.notes, timestamp),
        )

    conn.commit()
    conn.close()

    return {"success": True, "updated_at": timestamp}


# ---------------------------------------------------------------------------
# FRONTEND (served as static files so this is ONE deployable app)
# ---------------------------------------------------------------------------
FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

app.mount("/static", StaticFiles(directory=os.path.join(FRONTEND_DIR, "static")), name="static")


@app.get("/")
def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


@app.get("/create")
def serve_create():
    return FileResponse(os.path.join(FRONTEND_DIR, "create.html"))


@app.get("/ticket")
def serve_ticket_page():
    return FileResponse(os.path.join(FRONTEND_DIR, "ticket.html"))

"""
database.py
------------
Handles the SQLite connection and creates our two tables
(tickets, notes) the first time the app runs.

Why SQLite? The assignment says "keep it simple" - no need to
run a separate DB server for a small CRM. SQLite is just a file.
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "crm.db")


def get_connection():
    """Open a new connection to the SQLite database.

    We create a new connection per request (FastAPI handles many
    requests concurrently) instead of sharing one connection object,
    which avoids threading issues with SQLite.
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # lets us access columns by name, e.g. row["status"]
    return conn


def init_db():
    """Create tables if they don't already exist. Safe to call every startup."""
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Open',
            priority TEXT NOT NULL DEFAULT 'Medium',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)

    # NOTES table - optional per the spec, but useful for the "add notes" feature
    cur.execute("""
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id TEXT NOT NULL,
            note_text TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (ticket_id) REFERENCES tickets (ticket_id)
        )
    """)

    conn.commit()
    conn.close()

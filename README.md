# Support CRM 

A lightweight customer support ticketing system: create tickets, search/filter them,
view details, update status, and log internal notes.

**Stack:** FastAPI (Python) + SQLite + HTML/Tailwind/vanilla JS

## Architecture

```
support-crm/
├── backend/
│   ├── main.py          # FastAPI app: API routes + serves the frontend
│   ├── database.py       # SQLite connection + table setup
│   ├── requirements.txt
│   └── Procfile          # tells Railway how to start the app
├── frontend/
│   ├── index.html         # ticket list, search, filter
│   ├── create.html        # new ticket form
│   ├── ticket.html        # ticket detail / update
│   └── static/js/         # app.js, create.js, ticket.js
├── .env.example
└── .gitignore
```

It's a single deployable service: FastAPI serves both the JSON API (`/api/tickets...`)
and the static frontend pages, so there's only one URL to deploy and share.

### Database schema

**tickets** — id, ticket_id (e.g. `TKT-001`), customer_name, customer_email, subject,
description, status (Open / In Progress / Closed), priority (Low / Medium / High),
created_at, updated_at.

**notes** — id, ticket_id (FK), note_text, created_at.

### API endpoints

| Method | Endpoint              | Purpose                          |
|--------|-----------------------|-----------------------------------|
| POST   | /api/tickets           | Create a ticket                  |
| GET    | /api/tickets           | List tickets (`?status=`, `?search=`) |
| GET    | /api/tickets/{id}      | Get one ticket + its notes       |
| PUT    | /api/tickets/{id}      | Update status/priority, add a note |

### Stand-out feature: Priority (Low/Medium/High)

A real support team handling hundreds of tickets a day can't just work top-to-bottom
by date — they need to triage. Priority is the single highest-leverage addition for
that: it's cheap to add (one column, one dropdown) but changes how the list is scanned
day to day. **Trade-off:** it's one more field for the agent to set on every ticket
(minor friction), and I didn't build auto-sorting by priority in this version — that'd
be the natural next step.

## Run locally

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

Open http://localhost:8000

The SQLite file (`backend/crm.db`) is created automatically on first run — no setup needed.

## Deploy (Railway.app — free)

1. Push this repo to GitHub.
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo.
3. In the service settings, set **Root Directory** to `backend`.
4. Railway auto-detects Python and installs `requirements.txt`. It uses the `Procfile`
   to start the app with `uvicorn main:app --host 0.0.0.0 --port $PORT`.
5. Once deployed, Railway gives you a public URL — that's your submission link.

> Note: SQLite is a file on disk, so on Railway's free tier the data resets on
> redeploys (no persistent volume). That's fine for this assessment — mention it in
> your submission email as a known limitation / next step (e.g. Postgres for
> production).

## What I'd add with more time

- Auto-sort ticket list by priority, then date
- Ticket assignment to a specific support agent
- Email notification on status change
- Pagination for large ticket volumes

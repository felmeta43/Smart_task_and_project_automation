# Smart Task & Project Automation Assistant

An AI-powered SaaS tool for developers to plan projects, generate tasks, and review code.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, React Query |
| Backend | FastAPI, SQLAlchemy, PostgreSQL, JWT auth |
| AI Engine | OpenAI API (`gpt-4o-mini`) with offline fallback |
| Infra | Docker Compose |

## Features

- **Auth** — register, login, JWT-secured API
- **Projects** — create / list / delete projects
- **Tasks** — per-project Kanban board (To Do / In Progress / Done), manual add or AI-generated
- **AI Task Generator** — describe your project, get a structured task list instantly
- **AI Project Planner** — break any idea into modules, milestones and a timeline
- **AI Code Review** — paste code, get issues, suggestions and a summary

## Quick Start (Docker)

```bash
# 1. Clone and enter the repo
git clone <repo-url> && cd Smart_task_and_project_automation

# 2. Copy and configure environment files
cp backend/.env.example backend/.env
# Edit backend/.env — set SECRET_KEY and optionally OPENAI_API_KEY

cp frontend/.env.example frontend/.env.local

# 3. Start everything
docker compose up --build
```

- Frontend: http://localhost:3000  
- Backend API docs: http://localhost:8000/docs

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # edit as needed (DATABASE_URL defaults to SQLite)
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── api/routes/      # auth, projects, tasks, ai
│   │   ├── core/            # config, security
│   │   ├── crud/            # DB helpers
│   │   ├── db/              # SQLAlchemy engine + session
│   │   ├── models/          # ORM models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # AI engine (OpenAI + fallback)
│   │   └── main.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── app/             # Next.js App Router pages
│       ├── components/      # Navbar
│       └── lib/             # API client, auth context
└── docker-compose.yml
```

## AI Without an API Key

The AI engine works without `OPENAI_API_KEY` — it falls back to sensible heuristic responses so the app is fully usable for demos. Set the key in `backend/.env` to enable real GPT-powered generation.

## Upgrade Ideas

- GitHub integration (auto-analyse repos)
- Vector memory via FAISS / Pinecone (remember past projects)
- Stripe billing (free / pro tiers)
- VS Code extension
- Team collaboration / multi-user projects

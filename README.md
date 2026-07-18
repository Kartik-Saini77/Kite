# Kite — Video Conferencing Application

A modern, full-stack video conferencing web application inspired by Zoom, built with **Next.js**, **FastAPI**, and **SQLite**.

![Kite](https://img.shields.io/badge/Status-Development-blue) ![Next.js](https://img.shields.io/badge/Next.js-16-black) ![FastAPI](https://img.shields.io/badge/FastAPI-0.139-009688) ![SQLite](https://img.shields.io/badge/Database-SQLite-003B57)

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | Next.js (App Router) | 16.x |
| **Styling** | Tailwind CSS | v4 |
| **Backend** | FastAPI | 0.139+ |
| **ORM** | SQLAlchemy | 2.0+ |
| **Database** | SQLite | 3 |
| **Validation** | Pydantic | v2.13+ |
| **Config** | pydantic-settings | 2.14+ |
| **Language** | TypeScript (frontend), Python 3.14 (backend) |

---

## 📁 Project Structure

```
Kite (Zoom Clone)/
├── frontend/                      # Next.js 16 App
│   ├── src/
│   │   ├── app/                   # App Router pages
│   │   ├── components/            # React components
│   │   ├── api/                   # API client functions
│   │   ├── hooks/                 # Custom React hooks
│   │   └── types/                 # TypeScript interfaces
│   └── next.config.ts
│
├── backend/                       # FastAPI App
│   ├── main.py                    # Entry point
│   ├── config.py                  # Environment config
│   ├── database.py                # SQLAlchemy setup
│   ├── models.py                  # ORM models
│   ├── schemas/                   # Pydantic schemas
│   ├── repositories/              # Data access layer
│   ├── services/                  # Business logic layer
│   ├── routers/v1/                # API routes
│   └── seed.py                    # Sample data
│
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.12+
- **Git** (optional)

### 1. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Start the FastAPI server
python -m uvicorn main:app --reload --port 8000
```

The backend will:
- Create the SQLite database (`kite.db`)
- Create all tables automatically
- Seed sample data (1 user, 7 meetings, 11 participants)
- Start listening at `http://localhost:8000`

### 2. Frontend Setup

```bash
cd frontend

# Install Node.js dependencies
npm install

# Start the development server
npm run dev
```

The frontend runs at `http://localhost:3000` and proxies API calls to the backend via Next.js rewrites.

### 3. Open the App

Visit **http://localhost:3000** in your browser.

---

## ✨ Features

### Core Functionality
- **Dashboard** — Zoom-style landing page with upcoming/recent meetings
- **Instant Meeting** — Create and join a meeting instantly with one click
- **Join Meeting** — Enter via meeting ID or invite link with display name
- **Schedule Meeting** — Schedule future meetings with title, description, date/time, and duration
- **Meeting Room** — Full meeting interface with controls toolbar

### Host Controls
- **Mute/Unmute** individual participants
- **Mute All** non-host participants
- **Remove** participants from the meeting
- **End Meeting** to conclude the session

### UI/UX
- 🎨 Dark theme matching Zoom's design language
- 📱 Fully responsive (mobile, tablet, desktop)
- ⚡ Loading states with skeleton animations
- ❌ Error boundaries with retry buttons
- 🔗 Copyable meeting IDs and invite links
- ⏱️ Live meeting duration timer

---

## 🏗️ Architecture

### SOLID Principles

| Principle | Implementation |
|-----------|---------------|
| **SRP** | Separate files for models, schemas, repositories, services, and routers |
| **OCP** | New features added as new modules without changing existing ones |
| **LSP** | Schema inheritance: `MeetingBase` → `MeetingCreate` / `MeetingResponse` |
| **ISP** | Domain-specific schemas expose only relevant fields |
| **DIP** | Dependency injection via `dependencies.py` and FastAPI's `Depends()` |

### Data Flow

```
HTTP Request → Router → Service → Repository → SQLite
                 ↑          ↑          ↑
              Schemas   Business    DB Queries
             (Pydantic)   Logic    (SQLAlchemy)
```

---

## 📡 API Endpoints

All endpoints are versioned under `/api/v1`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/meetings` | Create a meeting |
| `GET` | `/api/v1/meetings/upcoming` | List upcoming meetings |
| `GET` | `/api/v1/meetings/recent` | List recent meetings |
| `GET` | `/api/v1/meetings/{id}/validate` | Validate a meeting |
| `PUT` | `/api/v1/meetings/{id}/end` | End a meeting |
| `POST` | `/api/v1/meetings/{id}/join` | Join a meeting |
| `GET` | `/api/v1/meetings/{id}/participants` | List participants |
| `PUT` | `/api/v1/meetings/{id}/participants/{pid}/mute` | Toggle mute |
| `DELETE` | `/api/v1/meetings/{id}/participants/{pid}` | Remove participant |
| `PUT` | `/api/v1/meetings/{id}/mute-all` | Mute all participants |
| `GET` | `/api/v1/users/me` | Get current user |

Interactive docs available at **http://localhost:8000/docs** (Swagger UI).

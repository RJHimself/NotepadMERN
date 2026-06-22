# Google Keep Clone

<p align="center">
  <img src="./Images/Login.png" alt="Login screen" width="600">
</p>
<p align="center">
  <img src="./Images/Home_Page.png" alt="Notes home screen" width="900">
</p>

---

<p align="center">
  <img src="./Images/Automated_Tests.png" alt="Notes home screen" width="900">
</p>

---

## Project Overview

Google Keep Clone is a **development and demonstration project** — a full-stack note-taking application inspired by Google Keep. It is intended for local development, learning, and portfolio demos. It is **not production-ready** and should not be deployed as-is without additional hardening.

The app lets users register, sign in, and manage personal notes with labels, colors, pinning, archiving, and search. The frontend is built with **React (Vite)** and **Tailwind CSS**. The backend is **Node.js/Express** with **MongoDB** (via Mongoose). Both services can be run together using **Docker Compose**.

When MongoDB is unavailable or `USE_MOCK_DB=true`, the backend falls back to an in-memory mock database so the app remains usable for local previews.

---

## Features

### Secure user authentication
- Register and log in with email and password.
- Passwords hashed with **bcrypt** before storage.
- **JWT** tokens with configurable expiration (`JWT_EXPIRES_IN`).
- Protected routes require a valid `Authorization: Bearer <token>` header.
- All logins verify credentials through bcrypt — there is no hardcoded auth bypass.

### Note management
- **Create, read, update, and delete** notes scoped to the logged-in user.
- **Pin and unpin** notes; pinned notes appear first in list responses.
- **Archive and unarchive** notes; filter by archived state via query parameter.
- **Color** notes using validated 6-digit hex values (e.g. `#ffffff`).

### Dynamic label system
- Assign multiple labels to individual notes.
- Add or remove labels via full note updates or partial `PATCH` requests.
- Fetch a distinct per-user label list via `GET /api/notes/labels`.

### Global case-insensitive search
- Search across **title**, **content**, and **labels** using the `search` query parameter on `GET /api/notes`.
- Filter by a specific label using the `label` query parameter.

### Paginated API responses
- `GET /api/notes` accepts `page` and `limit` query parameters.
- Responses include a `pagination` object with `page`, `limit`, `total`, and `totalPages`.
- Defaults: `page=1`, `limit=50` (maximum `limit=100`).

### Strict payload validation and schema constraints
- API routes validate note payloads before they reach the database.
- Mongoose schema enforces field boundaries, including:
  - Title: max 200 characters
  - Content: max 10,000 characters
  - Labels: max 20 labels, 50 characters each
  - Color: valid 6-digit hex code

### Frontend UI (Google Keep–style)
- Sidebar navigation for Notes, Archive, and Labels.
- Expandable note compose form with color picker.
- Responsive card-based notes grid with pinned / unpinned grouping.
- Toast feedback for actions.

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React, Vite, TypeScript, Tailwind CSS, Nginx (Dockerized) |
| **Backend** | Node.js, Express, Mongoose, bcrypt, JWT |
| **Testing** | Jest, Supertest |
| **Infrastructure** | Docker, Docker Compose |
| **Database** | MongoDB (with in-memory mock fallback) |

---

## Local Setup & Installation

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- (Optional) Node.js 20+ if running services outside Docker

### Step 1 — Configure environment variables

Copy the example environment files and fill in your values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` with your credentials:

```env
MONGODB_URI=mongodb://localhost:27017/keep_dev
USE_MOCK_DB=false
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
PORT=5000
CLIENT_ORIGIN=http://localhost:3000
```

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string. Leave empty to fall back to mock mode. |
| `USE_MOCK_DB` | Set to `true` to force in-memory storage (no MongoDB required). |
| `JWT_SECRET` | Secret used to sign JWTs. **Never commit real values to git.** |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`, `24h`). |
| `PORT` | Backend listen port (default `5000`). |
| `CLIENT_ORIGIN` | CORS allowed origin for the frontend. |

The frontend `.env` file is optional for Docker. For local Vite dev, you may set:

```env
VITE_BACKEND_URL=http://localhost:5000
```

### Step 2 — Build and run with Docker Compose

From the project root:

```bash
docker compose up --build
```

### Step 3 — Open the app

| Service | URL |
|---------|-----|
| **Frontend (default)** | [http://localhost:3000](http://localhost:3000) |
| **Backend API** | [http://localhost:5000](http://localhost:5000) |
| **Health check** | [http://localhost:5000/api/health](http://localhost:5000/api/health) |

The frontend container serves the Vite production build through Nginx and reverse-proxies `/api` requests to the backend.

### Stop containers

```bash
docker compose down
```

### Running without Docker (optional)

**Backend:**

```bash
cd backend
npm install
npm start
```

Runs at [http://localhost:5000](http://localhost:5000).

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Runs at [http://localhost:5173](http://localhost:5173) with `/api` proxied to the backend.

In mock mode, a seeded demo account is available (bcrypt-verified):

- Email: `demo@keep.local`
- Password: `demo1234`

---

## Running Tests

Automated backend tests use **Jest** and **Supertest**. They run against the in-memory mock database and do not require MongoDB.

```bash
cd backend
npm install
npm test
```

Test files:

- `backend/tests/auth.test.js` — registration validation, login failures, bcrypt authentication
- `backend/tests/notes.test.js` — auth guards, pagination, payload validation, note creation

---

## Recent Security Upgrades

The following improvements were made to align the project with safer development practices:

- **Secure credential injection** — Secrets such as `MONGODB_URI` and `JWT_SECRET` are loaded from `backend/.env` via Docker Compose `env_file`, not hardcoded in version control.
- **Removed authentication bypass** — All login attempts verify passwords through bcrypt; no hardcoded demo password shortcut on the backend.
- **Reproducible dependency installs** — `backend/package-lock.json` is committed; the backend Dockerfile uses `npm ci --omit=dev` for deterministic builds.
- **Paginated notes endpoint** — `GET /api/notes` uses `page` and `limit` to prevent unbounded queries and oversized responses.
- **Strict validation** — Note payloads are validated at the API route level and enforced in the Mongoose schema (field length limits, label count, hex color format).
- **Automated test coverage** — Auth and notes API routes are covered by Jest/Supertest integration tests.

---

## API Reference (summary)

Base URL: `http://localhost:5000/api`

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET` | `/api/auth/me` | Return the current user (requires token) |

### Notes (all require authentication)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/notes` | List notes (`?archived`, `?label`, `?search`, `?page`, `?limit`) |
| `GET` | `/api/notes/labels` | List distinct labels for the current user |
| `POST` | `/api/notes` | Create a note |
| `GET` | `/api/notes/:id` | Get a single note |
| `PUT` | `/api/notes/:id` | Update title, content, labels, or color |
| `PATCH` | `/api/notes/:id` | Pin, archive, or add/remove labels |
| `DELETE` | `/api/notes/:id` | Delete a note |

Every note endpoint enforces ownership — notes belonging to other users return `404`.

---

## Project Structure

```
.
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   ├── constants/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   └── tests/
└── frontend/
    ├── Dockerfile
    ├── .env.example
    ├── nginx.conf
    └── src/
```

---

## License

This project is provided as a development and demonstration application for educational purposes.

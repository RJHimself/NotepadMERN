# Google Keep Clone Project Documentation

## 1. Introduction

The Google Keep Clone is a full-stack note-taking application inspired by the core user experience of Google Keep. It provides a practical environment for capturing notes, organizing ideas, authenticating users, and managing personal content through a browser-based interface backed by an Express API.

The purpose of the project is to demonstrate a complete web application architecture for organizing thoughts and notes while preserving user boundaries through authentication and route-level ownership checks. Users can register, log in, create notes, update note metadata, search across their content, label notes, archive notes, and access a responsive React interface.

Key capabilities include:

- User registration and login with JSON Web Tokens.
- Password hashing with bcrypt.
- Authenticated note creation, retrieval, update, partial update, and deletion.
- Per-user labels, color selection, pinning, archiving, and global search.
- Paginated note listing for bounded API responses.
- MongoDB persistence through Mongoose, with an in-memory mock fallback for local previews and tests.
- Dockerized frontend and backend services.
- Jest and Supertest integration tests for authentication and notes behavior.

## 2. Technologies used

The repository contains three relevant JavaScript package manifests: the root `package.json`, `frontend/package.json`, and `backend/package.json`. The root package and `frontend` package both represent Vite-powered React frontend code, while `backend` contains the Express API.

| Area | Technologies and tools identified in the repository |
| --- | --- |
| Languages | JavaScript, TypeScript, JSX/TSX, CSS, Dockerfile syntax, YAML |
| Frontend framework | React `^18.3.1`, React DOM `^18.3.1` |
| Frontend build tooling | Vite `^5.4.2`, `@vitejs/plugin-react` `^4.3.1` |
| Styling | Tailwind CSS `^3.4.1`, PostCSS `^8.4.35`, Autoprefixer `^10.4.18` |
| Icons | `lucide-react` `^0.344.0` |
| Type tooling | TypeScript `^5.5.3` in the root package; frontend TypeScript configuration files |
| Linting | ESLint `^9.9.1`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` |
| Optional root dependency | `@supabase/supabase-js` `^2.57.4` appears in the root package manifest |
| Backend runtime | Node.js with Express `^4.19.2` |
| Backend middleware and utilities | CORS `^2.8.5`, dotenv `^16.4.5` |
| Authentication | JSON Web Tokens through `jsonwebtoken` `^9.0.2`; password hashing through `bcryptjs` `^2.4.3` |
| Database layer | MongoDB through Mongoose `^8.5.1`; in-memory mock storage in `backend/services/db.js` |
| Testing | Jest `^29.7.0`, Supertest `^7.0.0` |
| Containerization | Docker, Docker Compose `version: "3.9"` |
| Production static serving | Nginx `1.27-alpine` in the frontend Docker image |
| Node container base | `node:20-alpine` for backend and frontend build stages |

The `docker-compose.yml` file defines two application services:

- `backend`: builds from `./backend`, exposes port `5000`, reads `./backend/.env`, and injects environment defaults such as `PORT`, `JWT_EXPIRES_IN`, `USE_MOCK_DB`, and `CLIENT_ORIGIN`.
- `frontend`: builds from `./frontend`, serves the compiled Vite application on port `3000`, and depends on the backend service.

MongoDB is the intended persistent database through the `MONGODB_URI` environment variable. The current Compose file does not define a MongoDB container, so deployments should provide an external MongoDB service or explicitly enable mock mode for local demonstration.

## 3. Getting started

### Prerequisites

Install the following before running the project:

- Git.
- Docker and Docker Compose.
- Node.js 20 or later, if running either service outside Docker.
- A MongoDB connection string for persistent storage, unless `USE_MOCK_DB=true` is used.

### Clone the repository

Use the standard Git clone workflow:

```bash
git clone https://github.com/RJHimself/NotepadMERN
cd final-rj-google-keep
```

### Prepare environment files

Create runtime environment files from the examples:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

On Windows PowerShell, the equivalent commands are:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env` before starting the backend. For a persistent deployment, set `USE_MOCK_DB=false`, provide a real `MONGODB_URI`, and replace the default `JWT_SECRET` with a long random value. For a local demo without MongoDB, set `USE_MOCK_DB=true`.

The frontend `.env` file is optional in Docker because the production Nginx container proxies `/api` requests to the backend container. During local Vite development, `VITE_BACKEND_URL` can point to the Express server.

## 4. Usage instructions

### Run locally with Docker Compose

From the repository root, build and start both services:

```bash
docker compose up --build
```

After the containers start, open:

- Frontend application: `http://localhost:3000`
- Backend API root: `http://localhost:5000`
- Backend health check: `http://localhost:5000/api/health`

The frontend container serves the Vite build through Nginx. Its `nginx.conf` also reverse-proxies `/api/` requests to `http://backend:5000`, allowing the browser to call API routes from the same public frontend origin.

To stop the containers:

```bash
docker compose down
```

### Run services manually without Docker

Backend:

```bash
cd backend
npm install
npm start
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

The frontend development server uses the proxy configured in `frontend/vite.config.ts` and defaults to `http://localhost:5000` for backend API calls.

### Screenshot placeholders

Add your own screenshots to the `Images` directory and update these placeholders as needed:

![Login Screen](./Images/Login.png)

![Notes Dashboard](./Images/Home_Page.png)

## 5. Code and configuration

Repository link placeholder:

https://github.com/RJHimself/NotepadMERN

The backend is configured through `backend/.env`, which should be created from `backend/.env.example`. The example file demonstrates the required runtime values:

```env
# MongoDB connection string (leave empty to fall back to in-memory mock mode)
MONGODB_URI=mongodb+srv://username:password@cluster0.rramup0.mongodb.net/google_keep?appName=Cluster0

# Set to "true" to force in-memory mock storage (no MongoDB required)
USE_MOCK_DB=true

# Express listen port
PORT=5000

# Secret used to sign JWTs - use a long random string in real deployments
JWT_SECRET=change_me_to_a_long_random_secret

# JWT lifetime (e.g. 7d, 24h)
JWT_EXPIRES_IN=7d

# Comma-separated CORS allowed origins for the frontend
CLIENT_ORIGIN=http://localhost:3000
```

The frontend example configuration is:

```env
# Optional override for the Vite dev-server API proxy target
VITE_BACKEND_URL=http://localhost:5000
```

The Compose configuration injects environment defaults into the backend container:

```yaml
environment:
  USE_MOCK_DB: ${USE_MOCK_DB:-false}
  JWT_EXPIRES_IN: ${JWT_EXPIRES_IN:-7d}
  PORT: ${PORT:-5000}
  CLIENT_ORIGIN: ${CLIENT_ORIGIN:-http://localhost:3000}
```

Sensitive values such as `MONGODB_URI` and `JWT_SECRET` should remain in local or deployment-managed environment variables and should not be committed to version control.

## 6. Features

### JWT authentication

Authentication routes are implemented in `backend/routes/auth.js`. Users register with a username, email, and password. Passwords are hashed with bcrypt before persistence, and successful registration or login returns a JWT signed by `backend/middleware/auth.js`. Protected routes expect an `Authorization: Bearer <token>` header.

### Note CRUD

Authenticated users can create, list, retrieve, update, partially update, and delete notes through `backend/routes/notes.js`. Every note route is protected by `requireAuth`, and route handlers verify note ownership before returning, updating, or deleting individual note records.

### Labels

Notes support an array of labels. The backend normalizes labels before storage, removes empty labels, and avoids case-insensitive duplicates during creation and patch operations. The endpoint `GET /api/notes/labels` returns distinct labels for the current user.

### Global search

`GET /api/notes` supports a `search` query parameter. In the MongoDB-backed implementation, search uses case-insensitive regular expressions across `title`, `content`, and `labels`. The mock database mirrors this behavior with in-memory filtering.

### Pagination

`GET /api/notes` accepts `page` and `limit` query parameters. The backend defaults to `page=1` and `limit=50`, clamps the limit to a maximum of `100`, and returns pagination metadata with `page`, `limit`, `total`, and `totalPages`.

### Advanced security and stability functionality

- Strict payload validation is implemented in `backend/validators/notePayload.js` before note data reaches Mongoose.
- Schema-level constraints in `backend/models/Note.js` enforce title, content, label, and color boundaries.
- Environment variable injection is configured through Docker Compose and dotenv, keeping runtime secrets out of source code.
- Reproducible container builds are supported through committed lockfiles, Dockerized service builds, and backend `npm ci --omit=dev` installation.
- bcrypt hashing protects stored user passwords and verifies login attempts without exposing password hashes in API responses.
- Express JSON body size is limited to `1mb`, reducing the risk of oversized request payloads.
- Automated Jest/Supertest tests cover authentication validation, bcrypt login behavior, note authorization, pagination, invalid note payloads, and note creation.

## 7. Code structure

### Data Model

The application uses MongoDB as a document database through Mongoose models. The database design is centered on two primary collections: users and notes.

#### User schema

The `User` model is defined in `backend/models/User.js`. It contains:

- `username`: required string, trimmed, unique, minimum length of 2.
- `email`: required string, unique, lowercased, and trimmed.
- `password`: required string containing the bcrypt hash.
- `createdAt` and `updatedAt`: automatically created by the Mongoose `timestamps` option.

The public API deliberately returns user objects without the password field through the `toUserJSON` function in `backend/services/db.js`.

#### Note schema

The `Note` model is defined in `backend/models/Note.js`. It contains:

- `title`: optional string with a default empty value, trimmed, maximum length of 200.
- `content`: optional string with a default empty value, maximum length of 10,000.
- `labels`: array of strings, defaulting to an empty array, with validation for maximum count and maximum label length.
- `isPinned`: boolean, default `false`.
- `isArchived`: boolean, default `false`.
- `color`: string, default `#ffffff`, validated against a 6-digit hex color regular expression.
- `userId`: required ObjectId reference to the owning `User`.
- `createdAt` and `updatedAt`: automatically created by Mongoose timestamps.

The schema defines two indexes:

```javascript
noteSchema.index({ userId: 1, isArchived: 1, isPinned: -1, createdAt: -1 });
noteSchema.index({ title: 'text', content: 'text', labels: 'text' });
```

The compound index supports common list queries by owner, archive state, pin state, and recency. The text index expresses the intended searchable fields, while the current service implementation uses case-insensitive regular expressions for search behavior.

### Project Structure

The following tree summarizes the repository while excluding generated dependency folders such as `node_modules`, local secrets such as `backend/.env`, and editor metadata:

```text
.
|-- DOCUMENTATION.md
|-- README.md
|-- docker-compose.yml
|-- eslint.config.js
|-- index.html
|-- package-lock.json
|-- package.json
|-- postcss.config.js
|-- tailwind.config.js
|-- tsconfig.app.json
|-- tsconfig.json
|-- tsconfig.node.json
|-- vite.config.ts
|-- Images/
|   |-- Automated_Tests.png
|   |-- Home_Page.png
|   `-- Login.png
|-- backend/
|   |-- .dockerignore
|   |-- .env.example
|   |-- Dockerfile
|   |-- app.js
|   |-- jest.config.js
|   |-- package-lock.json
|   |-- package.json
|   |-- server.js
|   |-- constants/
|   |   `-- noteLimits.js
|   |-- middleware/
|   |   `-- auth.js
|   |-- models/
|   |   |-- Note.js
|   |   `-- User.js
|   |-- routes/
|   |   |-- auth.js
|   |   `-- notes.js
|   |-- services/
|   |   `-- db.js
|   |-- tests/
|   |   |-- auth.test.js
|   |   |-- notes.test.js
|   |   `-- helpers/
|   |       `-- setup.js
|   `-- validators/
|       `-- notePayload.js
|-- frontend/
|   |-- .dockerignore
|   |-- .env.example
|   |-- Dockerfile
|   |-- index.html
|   |-- nginx.conf
|   |-- package.json
|   |-- postcss.config.js
|   |-- tailwind.config.js
|   |-- tsconfig.json
|   |-- vite.config.ts
|   `-- src/
|       |-- App.tsx
|       |-- AuthScreen.tsx
|       |-- KeepApp.tsx
|       |-- NoteCard.tsx
|       |-- NoteCompose.tsx
|       |-- api.ts
|       |-- auth.tsx
|       |-- colors.ts
|       |-- index.css
|       |-- main.tsx
|       `-- vite-env.d.ts
`-- src/
    |-- App.tsx
    |-- AuthScreen.tsx
    |-- KeepApp.tsx
    |-- NoteCard.tsx
    |-- NoteCompose.tsx
    |-- api.ts
    |-- auth.tsx
    |-- colors.ts
    |-- index.css
    |-- main.tsx
    `-- vite-env.d.ts
```

The root `src/` directory mirrors the frontend application source. The Dockerized production frontend is built from the `frontend/` directory.

### MVC Architecture

Although the backend does not use a literal `controllers/` directory, the application follows a practical Model-View-Controller separation:

- Models: `backend/models/User.js` and `backend/models/Note.js` define the Mongoose data schemas and database constraints.
- Views: `frontend/src/*.tsx` contains the React interface. `AuthScreen.tsx` renders login and registration, `KeepApp.tsx` renders the main notes dashboard, `NoteCompose.tsx` handles note creation UI, and `NoteCard.tsx` handles individual note display and editing.
- Controllers and routes: `backend/routes/auth.js` and `backend/routes/notes.js` implement HTTP request handling, validation, authentication enforcement, and response construction.
- Service layer: `backend/services/db.js` abstracts storage operations and allows the same route handlers to work with either MongoDB or the in-memory mock database.
- Middleware: `backend/middleware/auth.js` verifies JWTs, loads the authenticated user, and attaches it to `req.user`.
- Validators: `backend/validators/notePayload.js` validates note creation, update, and patch payloads before data reaches the model layer.

### Detailed Feature Presentation: Note Creation and Pagination

The note creation and pagination workflow was developed around a bounded, authenticated API flow:

1. The frontend gathers user input in `frontend/src/NoteCompose.tsx`.
2. `notesApi.create` in `frontend/src/api.ts` normalizes the client payload and sends it to `POST /api/notes`.
3. `backend/routes/notes.js` validates the request body, normalizes labels, attaches the authenticated user ID, and calls the database service.
4. `backend/services/db.js` stores the note using either Mongoose or the mock database and returns a JSON-safe note object.
5. List requests call `GET /api/notes?page=&limit=`. The route parses pagination safely, and the database service applies sorting, skipping, limiting, and pagination metadata.

Annotated excerpt from `backend/routes/notes.js`:

```javascript
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function parsePagination(query) {
  // Convert untrusted query string values into integers.
  // Invalid, missing, zero, or negative page values fall back to page 1.
  const page = Math.max(1, parseInt(query.page, 10) || DEFAULT_PAGE);

  // The API accepts a client-provided limit, but clamps it between 1 and 100.
  // This prevents accidental or malicious unbounded note-list responses.
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));

  return { page, limit };
}

function normalizeLabels(labels) {
  // Accept arrays, null/undefined, or a single scalar label value.
  // Everything is converted into a clean array before persistence.
  const arr = Array.isArray(labels) ? labels : labels == null ? [] : [labels];
  const seen = new Set();
  const out = [];

  for (const l of arr) {
    // Convert each label to a string, trim whitespace, and ignore blanks.
    const s = String(l ?? '').trim();

    // Use lowercase only for duplicate detection, while preserving
    // the user's original capitalization in the stored label.
    if (s && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      out.push(s);
    }
  }

  return out;
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const { archived, label, search } = req.query;
    const { page, limit } = parsePagination(req.query);

    // The authenticated user's id scopes the query, so users only
    // receive their own notes. Filtering and pagination are delegated
    // to the database service.
    const result = await db().findNotesByUser(req.user.id, {
      archived: archived === 'true' || archived === '1',
      label: label || undefined,
      search: search || undefined,
      page,
      limit,
    });

    res.json(result);
  } catch (err) {
    console.error('[notes] list failed:', err);
    res.status(500).json({ error: 'Could not fetch notes' });
  }
});

router.post('/', async (req, res) => {
  try {
    // Route-level validation rejects oversized fields, invalid colors,
    // invalid label arrays, and non-boolean flags before storage.
    const validationErrors = validateNoteCreatePayload(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
    }

    const { title, content, labels, color, isPinned, isArchived } = req.body || {};

    // Only approved note fields are passed forward. The userId comes
    // from the verified JWT, never from the client payload.
    const note = await db().createNote(req.user.id, {
      title: (title ?? '').toString(),
      content: (content ?? '').toString(),
      labels: normalizeLabels(labels),
      color,
      isPinned,
      isArchived,
    });

    res.status(201).json({ note });
  } catch (err) {
    console.error('[notes] create failed:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Could not create note' });
  }
});
```

Annotated excerpt from the MongoDB implementation in `backend/services/db.js`:

```javascript
async findNotesByUser(userId, { archived = false, label, search, page = 1, limit = 50 } = {}) {
  // Every list query begins with user ownership and archive-state filters.
  // This is the main isolation boundary for multi-user note data.
  const filter = { userId, isArchived: !!archived };

  // Label filtering is case-insensitive and matches a complete label value.
  if (label) filter.labels = { $regex: `^${label}$`, $options: 'i' };

  let q = NoteModel.find(filter);

  if (search) {
    // Search is applied across title, content, and labels.
    // The regular expression is case-insensitive for user-friendly matching.
    const rx = { $regex: search, $options: 'i' };
    q = NoteModel.find({
      ...filter,
      $or: [{ title: rx }, { content: rx }, { labels: rx }],
    });
  }

  // Count first so the response can report total matching notes
  // independently from the current page size.
  const total = await q.clone().countDocuments();

  // Translate page/limit into MongoDB offset pagination.
  const skip = (page - 1) * limit;

  // Pinned notes are returned first; within each group, newer notes appear first.
  const docs = await q.sort({ isPinned: -1, createdAt: -1 }).skip(skip).limit(limit).exec();

  return {
    notes: docs.map(toNoteJSON),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
```

Annotated excerpt from `backend/models/Note.js`:

```javascript
const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: '',
      maxlength: NOTE_LIMITS.TITLE_MAX_LENGTH,
      trim: true,
    },
    content: {
      type: String,
      default: '',
      maxlength: NOTE_LIMITS.CONTENT_MAX_LENGTH,
    },
    labels: {
      type: [String],
      default: [],
      validate: {
        validator(value) {
          // The schema enforces the same label boundaries as the route validator:
          // labels must be an array, the array must not be too large, and each
          // label must be a non-empty string within the configured length.
          if (!Array.isArray(value) || value.length > NOTE_LIMITS.LABELS_MAX_COUNT) return false;
          return value.every(
            (label) =>
              typeof label === 'string' &&
              label.trim().length > 0 &&
              label.length <= NOTE_LIMITS.LABEL_MAX_LENGTH
          );
        },
        message: `Labels must be a non-empty array of strings (max ${NOTE_LIMITS.LABELS_MAX_COUNT} labels, ${NOTE_LIMITS.LABEL_MAX_LENGTH} chars each)`,
      },
    },
    isPinned: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
    color: {
      type: String,
      default: '#ffffff',
      validate: {
        // Note colors must be explicit 6-digit hex values such as #ffffff.
        validator: (value) => HEX_COLOR_REGEX.test(value),
        message: 'Color must be a 6-digit hex code (e.g. #ffffff)',
      },
    },
    // Each note belongs to exactly one user. Route handlers derive this value
    // from the authenticated JWT rather than trusting the request body.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Optimizes the dominant list pattern: notes for one user, in one archive
// state, with pinned notes and newest notes shown first.
noteSchema.index({ userId: 1, isArchived: 1, isPinned: -1, createdAt: -1 });

// Declares searchable fields for MongoDB text search capability.
noteSchema.index({ title: 'text', content: 'text', labels: 'text' });
```

## 8. Deployment

The project is designed for containerized deployment with separate frontend and backend images.

### Configure production environment

Create or provide production-grade environment variables for the backend:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority
USE_MOCK_DB=false
PORT=5000
JWT_SECRET=<long-random-production-secret>
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=https://your-production-frontend-domain.example
```

Deployment guidance:

- Use a managed MongoDB service or a secured MongoDB instance reachable from the backend container.
- Keep `USE_MOCK_DB=false` for persistent production deployments.
- Store `JWT_SECRET` and `MONGODB_URI` in the deployment platform's secret manager.
- Set `CLIENT_ORIGIN` to the exact frontend domain, or a comma-separated list of trusted origins.
- Avoid committing real `.env` files to the repository.

### Build and run with Docker Compose

Build both containers:

```bash
docker compose build
```

Start the stack in detached mode:

```bash
docker compose up -d
```

Check container status:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs backend
docker compose logs frontend
```

Stop the deployment:

```bash
docker compose down
```

### Build individual images

Backend image:

```bash
docker build -t keep-clone-backend ./backend
```

Frontend image:

```bash
docker build -t keep-clone-frontend ./frontend
```

The backend image installs production dependencies only and starts `server.js` on port `5000`. The frontend image uses a multi-stage build: Node.js builds the Vite assets, then Nginx serves the compiled static files and proxies `/api/` to the backend service.

### Production readiness notes

Before public deployment, confirm the following:

- The backend is connected to a persistent MongoDB database.
- `JWT_SECRET` is unique, long, and stored outside source control.
- TLS is terminated by the deployment platform, load balancer, or reverse proxy.
- CORS is restricted through `CLIENT_ORIGIN`.
- Container logs are collected by the hosting environment.
- Backups and monitoring are configured for the MongoDB database.

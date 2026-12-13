# Notes App

A full-stack notes application built for the internship project brief. Users sign up, log in, and manage
private rich-text notes. The backend is Node.js/Express on MySQL with Pino logging and global error
handling; the frontend is React. Both halves have unit tests and the repo is wired for SonarQube.

## Stack

| Layer     | Technology                                                                 |
| --------- | -------------------------------------------------------------------------- |
| Frontend  | React 19, React Router 7, TipTap rich-text editor, Vite, Socket.IO client  |
| Backend   | Node.js, Express 4, mysql2, JWT (jsonwebtoken), bcryptjs, Joi, Socket.IO   |
| Database  | MySQL 8                                                                    |
| Logging   | Pino + pino-http (request/response logs, redaction, request ids)           |
| Testing   | Mocha + Chai + Sinon + chai-http (backend), Jest + Testing Library (frontend) |
| Quality   | SonarQube (sonar-project.properties, lcov coverage), ESLint       |

## Features

- **Auth**: register, log in, log out; JWT bearer tokens; passwords hashed with bcrypt.
- **Notes**: create, read, update, delete; rich text (bold, italic, headings, lists, quotes, code, links);
  pin notes; every note is scoped to its owner.
- **Search & filter**: live search across title and content, "pinned only" filter.
- **Export / import**: download all notes as JSON, re-import them later.
- **Real-time**: Socket.IO pushes note changes to all of a user's open tabs/devices.
- **Logging**: every HTTP request/response, auth event, note change and error is logged with Pino;
  user activity is also stored in the `activity_log` table.
- **Exception handling**: a global Express error middleware turns any thrown error into a consistent
  JSON body (`{ error: { message, status, details? } }`) and logs it.
- **Profile**: user details, note count, member-since date, logout.

## Project layout

```
notes-app/
├── backend/
│   ├── src/
│   │   ├── app.js              # Express app (middleware, routes, error handler)
│   │   ├── server.js           # HTTP + Socket.IO bootstrap
│   │   ├── config/             # env config, Pino logger
│   │   ├── db/                 # MySQL pool, schema.sql, migrate.js
│   │   ├── middleware/         # auth (JWT), validate (Joi), errorHandler, activity
│   │   ├── controllers/        # HTTP layer
│   │   ├── services/           # business rules (hashing, sanitising, ownership)
│   │   ├── repositories/       # SQL data access
│   │   └── realtime/           # Socket.IO
│   └── test/                   # Mocha/Chai unit + API tests
├── frontend/
│   └── src/
│       ├── api/                # fetch client
│       ├── context/            # AuthContext
│       ├── components/         # Layout, NoteCard, RichTextEditor, ProtectedRoute
│       ├── pages/              # Login, Register, Dashboard, NoteEditor, Profile
│       ├── hooks/              # useNotesSocket
│       └── utils/              # formatting helpers
├── sonar-project.properties
├── docker-compose.sonar.yml
└── scripts/start-local-mysql.ps1
```

## Getting started

### Prerequisites

- Node.js 20+ and npm
- MySQL 8 running locally (or use `scripts/start-local-mysql.ps1` on Windows if you only have the
  MySQL binaries installed and no service)

### 1. Install dependencies

```powershell
npm run install:all
```

### 2. Configure the backend

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend/.env` and set `DB_USER`, `DB_PASSWORD` and a long random `JWT_SECRET`.

### 3. Create the database schema

```powershell
npm run migrate
```

This creates the `notes_app` database (if needed) and the `users`, `notes` and `activity_log` tables.

### 4. Run the app

In two terminals:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

Open http://localhost:5173. The Vite dev server proxies `/api` and `/socket.io` to the backend on
port 4000, so no CORS configuration is needed in development.

## API

All routes are under `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Path                 | Description                              |
| ------ | -------------------- | ---------------------------------------- |
| POST   | `/auth/register`     | Create account → `{ user, token }`       |
| POST   | `/auth/login`        | Log in → `{ user, token }`               |
| POST   | `/auth/logout`       | Log out (recorded in activity log)       |
| GET    | `/auth/me`           | Current user profile with note count     |
| GET    | `/notes?search=&pinned=1` | List the user's notes               |
| POST   | `/notes`             | Create a note                            |
| GET    | `/notes/:id`         | Read one note                            |
| PUT    | `/notes/:id`         | Update title / content / isPinned        |
| DELETE | `/notes/:id`         | Delete a note                            |
| GET    | `/notes/export`      | Download all notes as JSON               |
| POST   | `/notes/import`      | Import `{ notes: [...] }`                |
| GET    | `/health`            | Liveness check                           |

Errors always look like:

```json
{ "error": { "message": "Validation failed", "status": 400, "details": [{ "field": "email", "message": "..." }] } }
```

## Testing

```powershell
npm test
```

- **Backend** (`backend/test`): Mocha + Chai. Services and middleware are unit-tested with Sinon stubs;
  the HTTP API is tested end-to-end through Express with chai-http and the repository layer stubbed,
  so the suite needs no database.
- **Frontend** (`frontend/src/**/*.test.jsx`): Jest + Testing Library covering the API client,
  formatting utilities, `NoteCard`, `LoginPage` and `DashboardPage`.

Coverage reports (lcov, consumed by SonarQube):

```powershell
npm run test:coverage
```

## SonarQube

1. Start a local server (needs Docker):

   ```powershell
   docker compose -f docker-compose.sonar.yml up -d
   ```

2. Open http://localhost:9000, log in (admin / admin, then change the password), create a project with
   key `notes-app` and generate a token.
3. Install the scanner: `npm install -g sonarqube-scanner` (or use the SonarScanner CLI).
4. Produce coverage and run the analysis from the repo root:

   ```powershell
   npm run test:coverage
   ```

   ```powershell
   sonar-scanner -Dsonar.token=YOUR_TOKEN
   ```

Rules for JavaScript are configured in SonarQube under **Quality Profiles → JavaScript**. Extend the
built-in "Sonar way" profile and assign it to the project; good additions for this codebase are
unused variables (S1481), cognitive complexity (S3776) and hard-coded credentials (S2068).

## Logging

Pino writes structured JSON to stdout. In development the backend `dev` script pipes through
`pino-pretty`. Each request line carries a request id (`x-request-id` header or a generated UUID),
method, URL, status and response time. Authorization headers, cookies and passwords are redacted.

Levels used:

- `info` – requests, logins, registrations, note create/update/delete, imports/exports
- `warn` – 4xx responses, failed logins, slow queries
- `error` – 5xx responses and unexpected exceptions (with stack)
- `fatal` – startup failures, unhandled rejections

## Git workflow

Suggested branching strategy for this project:

- `main` – always deployable.
- `develop` – integration branch.
- `feature/<name>` – one branch per feature (e.g. `feature/rich-text-editor`), merged into `develop`
  via pull request.
- `fix/<name>` – bug fixes.

Write commits in the imperative ("Add note export endpoint"), keep them focused, and rebase or merge
`develop` into long-lived feature branches regularly.

## Environment variables (backend/.env)

| Name            | Default                  | Purpose                              |
| --------------- | ------------------------ | ------------------------------------ |
| `PORT`          | `4000`                   | API port                             |
| `NODE_ENV`      | `development`            | `production` hides 5xx details       |
| `LOG_LEVEL`     | `info`                   | Pino level                           |
| `CLIENT_ORIGIN` | `http://localhost:5173`  | Allowed CORS / Socket.IO origin      |
| `JWT_SECRET`    | —                        | Token signing secret (set this!)     |
| `JWT_EXPIRES_IN`| `7d`                     | Token lifetime                       |
| `DB_HOST` … `DB_NAME` | `127.0.0.1` / `notes_app` | MySQL connection               |

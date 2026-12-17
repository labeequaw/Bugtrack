# BugTrack — Software Issue and Quality Management Platform

BugTrack is a MERN-stack (MongoDB, Express.js, React, Node.js) software issue and quality management platform designed around three roles: **Admin**, **Tester**, and **Developer**.

## Technology Stack

- **Backend**: Node.js, Express 5, Mongoose 9, MongoDB Atlas
- **Authentication & Security**: JWT (`httpOnly` cookies), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`
- **Frontend**: React 19, Vite (currently starter template; BugTrack UI pending)

## Repository Structure

```text
BugTrack/
  client/                 # React + Vite frontend (starter scaffold)
  server/
    .env                  # Local environment config (gitignored)
    src/
      app.js              # Express app, middleware, routes, JSON error handling
      server.js           # Env loading, optional DNS override, DB connect & listen
      config/db.js        # MongoDB Atlas connection
      controllers/        # authController, projectController, projectMemberController
      middleware/         # authMiddleware, projectMiddleware
      models/             # User, Project, ProjectMember, Issue, Comment, Activity
      routes/             # authRoutes, projectRoutes
      services/           # activityService
      utils/              # errors, formatters, projectKey, transaction
  ARCHITECTURE.md         # System architecture and current module status
  DEVELOPMENT_LOG.md      # Chronological development log
  TESTING.md              # Verification results and testing scope
  package.json            # Root backend dependencies and scripts
```

## Running Locally

Run commands from the repository root (`BugTrack/`):

```bash
# Start backend API in watch mode (default port 5000)
npm run dev:server

# Start backend API once
npm run start:server
```

Required environment variables in `server/.env` (do not commit `.env`):
- `PORT` (defaults to `5000`)
- `NODE_ENV`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL` (e.g. `http://localhost:5173`)
- `DNS_SERVERS` (optional local DNS override for Atlas SRV resolution)

## Implemented Backend APIs

### Health
- `GET /api/health` — API health check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a user (assigns global role `developer`, sets `bugtrack_token` cookie)
- `POST /api/auth/login` — Authenticate user and set `bugtrack_token` cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/auth/me` — Get current authenticated user profile

### Projects (`/api/projects`, requires authentication)
- `POST /api/projects` — Create a project (auto-generates unique 2–10 char uppercase key if omitted; adds creator as project `admin`)
- `GET /api/projects` — List projects accessible to the logged-in user (optional `?status=active|archived`)
- `GET /api/projects/:projectId` — Get project details (project members)
- `PATCH /api/projects/:projectId` — Update project `name`, `description`, or `key` (project `admin` only; blocked if archived)
- `PATCH /api/projects/:projectId/archive` — Archive an active project (project `admin` only)
- `GET /api/projects/:projectId/activities` — List project activity history (project members)

### Project Team (`/api/projects/:projectId/members`, requires authentication)
- `GET /api/projects/:projectId/members` — List project members (project members)
- `POST /api/projects/:projectId/members` — Add an existing registered user by email with project role `admin`, `tester`, or `developer` (project `admin` only)
- `PATCH /api/projects/:projectId/members/:memberId` — Update a member's project role (project `admin` only; prevents demoting the last admin)
- `DELETE /api/projects/:projectId/members/:memberId` — Remove a project member (project `admin` only; prevents removing the last admin)

## Current Status

- **Implemented & Verified**: Backend foundation, MongoDB Atlas connection, cookie-based auth, Projects & Team Management APIs, project-level RBAC, and project/member activity logging.
- **Pending**: Issue management APIs, comment APIs, tester verification workflows, React frontend UI, and persistent automated tests.

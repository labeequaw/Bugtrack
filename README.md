# BugTrack — Software Issue and Quality Management Platform

BugTrack is a MERN-stack (MongoDB, Express.js, React, Node.js) software issue and quality management platform designed around three roles: **Admin**, **Tester**, and **Developer**.

## Technology Stack

- **Backend**: Node.js, Express 5, Mongoose 9, MongoDB Atlas
- **Authentication & Security**: JWT (`httpOnly` cookies), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`
- **Frontend**: React 19, Vite 4, JavaScript, CSS
## Repository Structure

```text
BugTrack/
client/
  src/
    App.jsx               # Main application, authentication and project navigation
    App.css               # Application styling
    api.js                # Frontend API integration
    IssuesWorkspace.jsx   # Issue workspace, details, comments and assignments  server/
    .env                  # Local environment config (gitignored)
    src/
      app.js              # Express app, middleware, routes, JSON error handling
      server.js           # Env loading, optional DNS override, DB connect & listen
      config/db.js        # MongoDB Atlas connection
      controllers/        # authController, issueController, projectController, projectMemberController
      middleware/         # authMiddleware, projectMiddleware
      models/             # User, Project, ProjectMember, Issue, Comment, Activity
      routes/             # authRoutes, issueRoutes, projectRoutes
      services/           # activityService
      utils/              # errors, formatters, issueWorkflow, projectKey, transaction
  ARCHITECTURE.md         # System architecture and current module status
  DEVELOPMENT_LOG.md      # Chronological development log
  TESTING.md              # Verification results and testing scope
  package.json            # Root backend dependencies and scripts
```

## Running Locally
# Start React frontend (in a separate terminal)
cd client
npm install
npm run dev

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

### Issues (`/api/projects/:projectId/issues`, requires authentication & project membership)
- `POST /api/projects/:projectId/issues` — Create an issue with atomic `PROJECTKEY-NUMBER` key (`issueKey`); active project members allowed (`admin`/`tester` only for initial `assignee` or non-empty `resolutionNote`)
- `GET /api/projects/:projectId/issues` — List project issues with filters (`status`, `priority`, `severity`, `type`, `assignee`), search (`search` across `issueKey`, `title`, `description`), pagination (`page`, `limit`), and sorting (`newest`, `oldest`, `updated`)
- `GET /api/projects/:projectId/issues/:issueId` — Get project-isolated issue details
- `PATCH /api/projects/:projectId/issues/:issueId` — Update issue fields and workflow status (`open -> in_progress -> in_review -> resolved`, plus `in_review -> in_progress` requiring `resolutionNote` by `tester`/`admin`)
- `PATCH /api/projects/:projectId/issues/:issueId/assign` — Assign or unassign (`null`) an issue to an active member of the same project (`admin`/`tester` only)

#### Issue Permission Matrix

| Action | Project `admin` | Project `tester` | Project `developer` |
|---|---|---|---|
| View / list issues | Allowed | Allowed | Allowed |
| Create issue (`status: "open"`) | Allowed | Allowed | Allowed (without initial `assignee` or `resolutionNote`) |
| Assign / unassign issue | Allowed | Allowed | Denied (`403`) |
| Update ordinary fields (`open` / `in_progress` / `in_review`) | Allowed | Allowed | Assigned issues only (`403` otherwise) |
| Update metadata on `resolved` issue (without reopening) | Allowed | Allowed | Denied (`403`) |
| Modify `resolutionNote` | Allowed | Allowed | Denied (`403`) |
| Transition `open -> in_progress` / `in_progress -> in_review` | Allowed | Allowed | Assigned issues only (`403` otherwise) |
| Verify (`in_review -> resolved`) / Reject (`in_review -> in_progress` + `resolutionNote`) | Allowed | Allowed | Denied (`403`) |

## Current Status

- **Implemented & Verified**: MERN project foundation, MongoDB Atlas connection, cookie-based authentication, Projects & Team Management APIs, Issue Management & Workflow APIs, Comments API, project-level RBAC, and transactional activity logging.
- **Frontend Implemented**: React authentication interface, project dashboard and navigation, issue workspace, issue creation, issue status updates, issue details, comments, and issue assignment/unassignment.
- **Frontend Verification**: Manually verified issue creation, status persistence, comment persistence, assignment and unassignment persistence. Production frontend build completed successfully using `npm run build`.
- **Pending**: Dedicated login/logout integration checks, automated frontend tests, persistent test-runner configuration through `npm test`, and comprehensive end-to-end regression testing.

### Comments (`/api/projects/:projectId/issues/:issueId/comments`, requires authentication and project membership)

- `GET .../comments` — List issue comments in chronological order with pagination (`page`, `limit`; default limit 20, maximum 100).
- `POST .../comments` — Add a comment. Content is trimmed and must contain 1–3000 characters.
- `PATCH .../comments/:commentId` — Edit a comment. Only its author may edit it.
- `DELETE .../comments/:commentId` — Delete a comment. The author or a project admin may delete it.

All comment operations are scoped to the specified project and issue. Comment mutations are blocked for archived projects. Comment changes and their corresponding activity records are written transactionally.

#### Comment Permission Matrix

| Action | Project `admin` | Project `tester` | Project `developer` |
|---|---|---|---|
| List comments | Allowed | Allowed | Allowed |
| Add comment | Allowed | Allowed | Allowed |
| Edit own comment | Allowed | Allowed | Allowed |
| Edit another member's comment | Denied (`403`) | Denied (`403`) | Denied (`403`) |
| Delete own comment | Allowed | Allowed | Allowed |
| Delete another member's comment | Allowed | Denied (`403`) | Denied (`403`) |

# BugTrack - System Architecture

## 1. Project Overview

BugTrack is a Software Issue and Quality Management Platform.

It is designed to support software teams in reporting, assigning,
tracking and verifying software defects.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js with Vite |
| Backend | Node.js |
| API framework | Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT and bcryptjs |
| Security middleware | Helmet and express-rate-limit |
| Cross-origin requests | CORS |
| Cookie handling | cookie-parser |

## 3. High-Level Architecture

React Frontend
      |
      | HTTP / REST API
      v
Express Application
      |
      | Middleware
      v
Controllers and Routes
      |
      | Mongoose
      v
MongoDB Atlas

The frontend communicates with the backend through REST APIs.
The backend uses Mongoose to interact with MongoDB Atlas.

## 4. Current Backend Structure

```text
server/
  .env
  src/
    app.js
    server.js
    config/
      db.js
    controllers/
      authController.js
      projectController.js
      projectMemberController.js
    middleware/
      authMiddleware.js
      projectMiddleware.js
    models/
      Activity.js
      Comment.js
      Issue.js
      Project.js
      ProjectMember.js
      User.js
    routes/
      authRoutes.js
      projectRoutes.js
    services/
      activityService.js
    utils/
      errors.js
      formatters.js
      projectKey.js
      transaction.js
```

### Implemented modules

- `server.js`: Loads environment configuration, applies the optional DNS override, connects to MongoDB and starts the HTTP server.
- `app.js`: Configures Express, security middleware, request parsing, CORS, rate limiting, `/api/health`, `/api/auth`, `/api/projects`, JSON 404 fallback, and centralized error handling (returning generic `"Internal server error."` on unexpected 500 errors while logging details server-side).
- `config/db.js`: Establishes the MongoDB connection using Mongoose.
- `models/`: Mongoose schemas for `User`, `Project`, `ProjectMember`, `Issue`, `Comment`, and `Activity`.
- `controllers/authController.js` & `routes/authRoutes.js`: Cookie-based JWT registration, login, logout, and current-user profile (`/api/auth/*`).
- `middleware/authMiddleware.js`: `protect` session verification and `authorize` global-role check.
- `middleware/projectMiddleware.js`: `requireProjectAccess` project lookup, membership verification, and project-level role enforcement.
- `controllers/projectController.js`, `controllers/projectMemberController.js`, & `routes/projectRoutes.js`: Transaction-safe project CRUD/archival, activity listing, and team member management (`/api/projects/*`) with active-project write-lock serialization (`timestamps: false`) for concurrent member additions, admin demotions/removals, and project archiving.
- `services/activityService.js`: Session-aware audit activity persistence helper.
- `utils/errors.js`, `utils/transaction.js`, `utils/projectKey.js`, & `utils/formatters.js`: Client-safe `AppError`, MongoDB `withTransaction` wrapper, unique uppercase project key generation/validation, and safe user summary formatting.

### Planned modules

- Issue management controllers and routes (creation, assignment, status transitions, tester verification).
- Comment controllers and routes.
- Issue-level activity queries and frontend API integration.

## 5. Security Design

- Environment-specific configuration is stored in server/.env.
- Environment files are excluded from Git.
- Helmet provides HTTP security headers.
- CORS is configured for the frontend origin.
- API requests are rate-limited.
- Cookie parsing is enabled for future cookie-based authentication.
- Password hashing and JWT authentication are planned.
- Authorization will be enforced by backend middleware.

## 6. Database Design

All six Mongoose models are defined in `server/src/models/`:

- `users`: `User` accounts (`admin`, `tester`, `developer`, `isActive`, `passwordHash` excluded by default).
- `projects`: `Project` records (`name`, unique uppercase `key`, `description`, `createdBy`, `status`: `active | archived`).
- `projectmembers`: `ProjectMember` records (`project`, `user`, project-level `role`, `addedBy`, unique compound index `{ project, user }`).
- `issues`: `Issue` schema defined (not yet exposed via routes/controllers).
- `comments`: `Comment` schema defined (not yet exposed via routes/controllers).
- `activities`: `Activity` audit records for project, membership, and planned issue actions.

Project membership controls project-level visibility and role permissions (`admin`, `tester`, `developer`) independently of a user's global `User.role`.

## 7. Issue Lifecycle - Planned

Open -> In Progress -> In Review -> Resolved

Tester verification will determine whether an issue can be accepted
as resolved or returned to development with an explanation.

Lifecycle transitions will be enforced by the backend.

## 8. Runtime Configuration

- Backend development port: 5000
- Frontend development origin: http://localhost:5173
- Database: MongoDB Atlas
- Environment: development

A configurable DNS_SERVERS environment variable is currently supported
as a local development workaround for the machine's Node.js DNS setup.
It is optional and should not be treated as a production deployment
requirement.

## 9. Current Implementation Status

Implemented and verified:
- Express application foundation, security middleware, rate limiting, and `/api/health`.
- MongoDB Atlas connection and environment configuration.
- Authentication endpoints (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) via HTTP integration checks.
- Project management endpoints (`/api/projects`, `/api/projects/:projectId`, `/api/projects/:projectId/archive`, `/api/projects/:projectId/activities`).
- Project team management endpoints (`/api/projects/:projectId/members`, `/api/projects/:projectId/members/:memberId`) with project-level RBAC and last-admin safeguards.

Implemented as schemas only (API endpoints pending):
- `Issue` and `Comment` Mongoose models.

Pending:
- Issue management APIs (reporting, assignment, status transitions, tester verification).
- Comment APIs.
- React frontend application (currently Vite starter template).
- Persistent automated test suite (`npm test`).

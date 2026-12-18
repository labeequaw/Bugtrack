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
## 3.1 Frontend Architecture

The React application is organized around the following components:

```text
client/
  src/
    App.jsx
    App.css
    api.js
    IssuesWorkspace.jsx
```

- `App.jsx`: Main application component responsible for authentication screens, session restoration, project navigation, dashboard, and project creation.
- `App.css`: Application-wide styling, including authentication, dashboard, project navigation, issue cards, and issue detail views.
- `api.js`: Centralized API client for communicating with the Express backend. Sends credentials with requests to support cookie-based authentication.
- `IssuesWorkspace.jsx`: Project issue workspace responsible for issue listing, issue creation, status updates, issue details, project member loading, assignment/unassignment, and issue comments.

The frontend communicates with the backend through REST endpoints. Authentication cookies are sent with API requests using `credentials: "include"`.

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
      issueController.js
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
      issueRoutes.js
      projectRoutes.js
    services/
      activityService.js
    utils/
      errors.js
      formatters.js
      issueWorkflow.js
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
- `controllers/issueController.js`, `routes/issueRoutes.js`, & `utils/issueWorkflow.js`: Project-scoped issue management APIs (`/api/projects/:projectId/issues/*`), atomic per-project issue numbering (`Project.issueCounter`), filtering/search/pagination/sorting, active-member assignment validation, role-aware status transition workflow, and atomic `Activity` logging.
- `services/activityService.js`: Session-aware audit activity persistence helper.
- `utils/errors.js`, `utils/transaction.js`, `utils/projectKey.js`, & `utils/formatters.js`: Client-safe `AppError`, MongoDB `withTransaction` wrapper, unique uppercase project key generation/validation, and safe user summary formatting.

### Implemented additional modules

- `controllers/commentController.js` and comment routes: Project- and issue-scoped comment listing, creation, editing, and deletion with authorization and transactional activity logging.
- React frontend API integration and issue workspace UI: Authentication, project navigation, issue management, comments, and assignment/unassignment.

### Remaining work

- Automated frontend tests.
- Persistent test-runner configuration.
- Comprehensive end-to-end regression testing.

## 5. Security Design

- Environment-specific configuration is stored in server/.env.
- Environment files are excluded from Git.
- Helmet provides HTTP security headers.
- CORS is configured for the frontend origin.
- API requests are rate-limited.
- Cookie parsing supports HTTP-only JWT authentication cookies.
- Passwords are hashed using bcryptjs.
- JWT authentication is enforced by authentication middleware.
- Project-level authorization is enforced by project membership middleware.

## 6. Database Design

All six Mongoose models are defined in `server/src/models/`:

- `users`: `User` accounts (`admin`, `tester`, `developer`, `isActive`, `passwordHash` excluded by default).
- `projects`: `Project` records (`name`, unique uppercase `key`, `description`, `createdBy`, `status`: `active | archived`, `issueCounter` for atomic per-project issue numbering).
- `projectmembers`: `ProjectMember` records (`project`, `user`, project-level `role`, `addedBy`, unique compound index `{ project, user }`).
- `issues`: `Issue` records (`project`, `issueNumber`, `issueKey`, `title`, `description`, `type`, `status`, `priority`, `severity`, `reporter`, `assignee`, `labels`, `dueDate`, `resolutionNote`; unique indexes `{ project, issueNumber }` and `{ project, issueKey }`, plus `{ project, status, createdAt }` and `{ project, assignee }`).
- `comments`: `Comment` records with project, issue, author, content, timestamps, and query indexes.
- `activities`: `Activity` audit records for project, membership, issue, and comment lifecycle actions, including `comment_added`, `comment_updated`, and `comment_deleted`.

Project membership controls project-level visibility and role permissions (`admin`, `tester`, `developer`) independently of a user's global `User.role`.

## 7. Issue Lifecycle & Permissions

Implemented status transitions enforced by `utils/issueWorkflow.js`:

- `open` -> `in_progress` (project `admin`, `tester`, or assigned `developer`)
- `in_progress` -> `in_review` (project `admin`, `tester`, or assigned `developer`)
- `in_review` -> `resolved` (project `tester` or `admin` only)
- `in_review` -> `in_progress` (project `tester` or `admin` only; requires non-empty `resolutionNote` explanation)

Permission summary:
- View/list issues: all active project members (`admin`, `tester`, `developer`).
- Create issues: all active project members (only `admin`/`tester` may set initial `assignee` or non-empty `resolutionNote`).
- Assign/unassign issues: project `admin` and `tester` only (target must be an active `ProjectMember` of the same project).
- Update issue fields/status: project `admin` and `tester` on any project issue (including legitimate metadata corrections on `resolved` issues without implicitly reopening them); `developer` only on issues assigned to them when `status !== "resolved"` (cannot modify `resolutionNote`, assign issues, or resolve/reject `in_review` issues).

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
- Project management endpoints and project team management endpoints with project-level RBAC and last-admin safeguards.
- Issue management endpoints with atomic numbering, filtering/search/pagination, role-based workflow transitions, and atomic `Activity` logging.
- Comment APIs for listing, creating, editing, and deleting issue comments.
- Comment authorization, project/issue isolation, content validation, pagination, and archived-project mutation protection.
- Transactional comment and corresponding activity-record writes.

Implemented and verified:
- Express application foundation, security middleware, rate limiting, and `/api/health`.
- MongoDB Atlas connection and environment configuration.
- Authentication endpoints and cookie-based session handling.
- Project management and team management endpoints with project-level RBAC and last-admin safeguards.
- Issue management endpoints with atomic numbering, filtering/search/pagination, role-based workflow transitions, and atomic Activity logging.
- Comment APIs for listing, creating, editing, and deleting issue comments.
- Comment authorization, project/issue isolation, content validation, pagination, and archived-project mutation protection.
- Transactional comment and corresponding activity-record writes.
- React frontend authentication, project dashboard/navigation, issue workspace, issue creation, status updates, issue details, comments, and assignment/unassignment.
- Manual browser verification of issue status, comment, and assignment persistence after refresh.
- Successful Vite production build (`npm run build`).

Pending:
- Dedicated login/logout integration checks.
- Automated frontend tests.
- Persistent automated test-runner configuration and integration into `npm test`.
- Comprehensive end-to-end regression testing and responsive layout testing.
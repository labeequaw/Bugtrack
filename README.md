# BugTrack — Software Issue and Quality Management Platform

BugTrack is a MERN-based issue tracking application designed to help software teams create projects, report and manage issues, track issue progress, assign work to team members, and collaborate through comments.

## Features

### Authentication
- User registration and login.
- Password hashing with bcrypt.
- JWT-based authentication using HTTP-only cookies.
- Session restoration and logout.

### Project Management
- Create and view projects.
- Assign a unique project key.
- Archive projects.
- Project-level membership and role management through the backend API.

### Issue Management
- Create and view project issues.
- Categorise issues as bugs, features, or tasks.
- Set priority and severity.
- Assign issues to project members or leave them unassigned.
- Track issue status through the workflow:
  `Open → In Progress → In Review → Resolved`
- Filter issues by status in the frontend.
- Backend API supports additional filtering, pagination, sorting, and search.

### Comments and Collaboration
- Add comments to issues.
- Edit comments authored by the current user.
- Delete comments according to project permissions.
- Record issue and comment activities.

### Validation and Security
- Server-side input validation.
- Role-based access control.
- Protected API routes.
- HTTP-only authentication cookies.
- Password hashing.
- Security headers, CORS configuration, and rate limiting.
- Consistent error handling.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, JavaScript, CSS |
| Frontend tooling | Vite 4 |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JSON Web Tokens, bcryptjs |
| Security | Helmet, CORS, express-rate-limit, cookie-parser |
| Version control | Git, GitHub |

## Architecture

BugTrack follows a client-server architecture. The React frontend communicates with the Express REST API, which handles authentication, validation, business logic, and MongoDB operations.

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B -->|HTTP requests with credentials| C[Express REST API]
    C --> D[Authentication and Authorization]
    C --> E[Controllers and Services]
    E --> F[Mongoose Models]
    F --> G[(MongoDB Atlas)]
    E --> H[Activity Records]
```

### Main components

- **Client:** React interface for authentication, projects, issues, assignments, and comments.
- **Server:** Express routes, controllers, middleware, services, and validation.
- **Database:** MongoDB collections managed through Mongoose models.
- **Authentication:** JWT stored in an HTTP-only cookie.

## Repository Structure

```text
BugTrack/
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── IssuesWorkspace.jsx
│   │   ├── api.js
│   │   └── ...
│   └── package.json
├── server/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       └── server.js
├── docs/
├── scripts/
├── ARCHITECTURE.md
├── CODE0_USAGE.md
├── DEVELOPMENT_LOG.md
├── README.md
├── TESTING.md
└── package.json
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or an accessible MongoDB instance
- Git

### 1. Clone the repository

```bash
git clone https://github.com/labeequaw/Bugtrack.git
cd Bugtrack
```

### 2. Install backend dependencies

Run this command from the repository root:

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `server/` directory.

Add the following variables, replacing the example values with your own:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
```

`DNS_SERVERS` is an optional configuration variable if required by your environment.

Do not commit real credentials, database connection strings, or secret keys to GitHub.

### 4. Start the backend

Open a terminal at the repository root:

```bash
npm run dev:server
```

The backend runs at:

```text
http://localhost:5000
```

The health endpoint is:

```text
http://localhost:5000/api/health
```

### 5. Install frontend dependencies

Open a second terminal:

```bash
cd client
npm install
```

### 6. Start the frontend

From the `client/` directory:

```bash
npm run dev
```

Open the local Vite URL shown in the terminal. The default development URL is:

```text
http://localhost:5173
```

The frontend uses `http://localhost:5000/api` as its default API base URL. To override it, create `client/.env` and set:

```env
VITE_API_URL=http://localhost:5000/api
```

## API Overview

The backend exposes REST API endpoints under `/api`.

| Module | Base endpoint | Purpose |
|---|---|---|
| Health | `/api/health` | Check server health |
| Authentication | `/api/auth` | Register, login, logout, and retrieve the current user |
| Projects | `/api/projects` | Create, list, view, update, and archive projects |
| Project members | `/api/projects/:projectId/members` | Manage project membership |
| Issues | `/api/projects/:projectId/issues` | Create, list, retrieve, and update issues |
| Issue assignment | `/api/projects/:projectId/issues/:issueId/assign` | Assign or unassign an issue |
| Comments | `/api/projects/:projectId/issues/:issueId/comments` | List, create, edit, and delete issue comments |

The API also supports issue filtering, pagination, and sorting. Refer to the server route and controller files for the request and response details.

## Roles and Permissions

Project-level roles include:

- **Admin:** Project administration and management permissions.
- **Tester:** Issue review and testing-related permissions.
- **Developer:** Work on issues assigned to them and participate in issue discussions.

Access is enforced by backend authorization checks. For example, developers can update issues assigned to them, while project admins and testers have additional management permissions.

## Testing and Verification

The project has been checked through backend API verification and manual frontend testing.

Verified workflows include:

- User registration/login, logout, and session restoration.
- Project creation and persistence after refresh.
- Duplicate project key rejection.
- Issue creation and validation.
- Issue status transitions and persistence.
- Issue assignment and unassignment.
- Comment creation, editing, and deletion permissions.
- Comment persistence after refresh.
- Production frontend build.

The frontend production build can be checked with:

```bash
cd client
npm run build
```

The current frontend build has completed successfully.

The comment API verification script can be run from the repository root with:

```bash
node scripts/verify_comments_api.js
```

**Testing note:** The root `npm test` command is currently a placeholder and is not a configured test suite. Frontend end-to-end automation is also still pending. See [TESTING.md](TESTING.md) for the documented verification results and outstanding tests.

## Current Limitations and Future Improvements

- Add frontend issue search and additional filter controls.
- Build a dedicated frontend interface for project member management.
- Improve user-facing validation feedback for empty comment submissions.
- Add automated frontend and end-to-end tests.
- Perform additional responsive layout and cross-browser testing.

## Development Documentation

The repository includes supporting documentation:

- [ARCHITECTURE.md](ARCHITECTURE.md) — application structure and technical architecture.
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) — chronological development activities.
- [TESTING.md](TESTING.md) — manual and automated verification records.
- [CODE0_USAGE.md](CODE0_USAGE.md) — documented AI development tool setup and usage.

## AI-Assisted Development

AI development tool setup and usage are documented in `CODE0_USAGE.md`. The development record should reflect the tools and assistance actually used during implementation; no unverified AI-generated contributions are claimed here.

## Repository

GitHub: https://github.com/labeequaw/Bugtrack

---

**Project:** BugTrack
**Description:** Software Issue and Quality Management Platform

## AI Development Experience - Code0

Code0 was configured and evaluated as part of the BugTrack development environment.

The following five Code0-related tasks were completed:

1. **Extension installation:** Installed and configured the CodeZero extension in Visual Studio Code.
2. **AI provider configuration:** Configured GitHub Copilot as the AI provider, with the Default model and Code-Zero agent.
3. **Repository integration:** Connected the BugTrack GitHub repository to Code0.
4. **Repository indexing:** Verified repository indexing, including six indexed project files.
5. **AI session verification:** Tested AI-session communication with a basic prompt and confirmed a successful response.

**Usage scope:** Code0 was not used to generate, modify, debug, or implement the application's source code. Its use was limited to environment configuration, repository integration, indexing, and basic AI-session verification.

The application implementation and testing were performed separately. Further details are available in `CODE0_USAGE.md` and `DEVELOPMENT_LOG.md`.
## Application Screenshots

### Login
![BugTrack Login](docs/screenshots/01-login.png)

### Project Dashboard
![BugTrack Dashboard](docs/screenshots/02-dashboard.png)

### Issue Workspace
![BugTrack Issues](docs/screenshots/03-issues.png)

### Issue Details, Comments and Assignment
![BugTrack Issue Details](docs/screenshots/04-issue-details.png)

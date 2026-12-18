# BugTrack - Development Log

## Project Information
- Project: BugTrack
- Description: Software Issue and Quality Management Platform
- Stack: MongoDB, Express.js, React.js, Node.js
- Assessment: Frigga Cloud Software Developer Intern
- Development start: 16 December 2026

## 1. Environment Setup
| Component | Version / Details | Status |
|---|---|---|
| Node.js | 24.15.0 | Verified |
| npm | 11.12.1 | Verified |
| Git | 2.55.0.windows.5 | Verified |
| VS Code | Installed | Verified |
| CodeZero | Copilot provider; Code-Zero agent | Setup and AI session verified |
| MongoDB | MongoDB Atlas with Mongoose 9 | Connected and integration-tested |
| React | 19.3.1 | Frontend implemented |
| Vite | 4.5.14 | Production build verified |
| Express | 5.3.0 | Backend implemented |

## 2. Development Activities

### Activity 01 - Frigga Account Registration
- Created a Frigga account.
- Status: User confirmed completion.

### Activity 02 - CodeZero Installation
- Installed and opened CodeZero in VS Code.
- AI Provider displayed: Copilot.
- Agent displayed: Code-Zero.
- Repository sharing/indexing: Pending verification.
- Evidence: VS Code screenshot.

### Activity 03 - Project Environment Verification
- Verified Node.js, npm and Git.
- All three commands executed successfully.
- Status: Completed.

### Initial Plan - Project Initialisation
- This was the initial planned activity. Project initialisation was subsequently completed and documented in Activity 05.

## 3. Bugs, Issues, and Known Limitations

No unresolved backend integration failures are recorded in the completed verification suites.

The following frontend improvements remain:
- Frontend issue search and additional filter controls.
- Dedicated project member management interface.
- Clear user-facing validation feedback for empty comment submissions.
- Additional responsive layout testing.
- Automated frontend and end-to-end regression tests.

See TESTING.md for detailed verification results.
## 4. Technical Decisions
- Use React with Vite for the frontend.
- Use Node.js and Express for the backend.
- Use MongoDB Atlas with Mongoose.
- Maintain separate client and server directories.

## 5. Testing and Verification

### Backend Verification
- Project and team API integration: 32/32 passed.
- Transaction, concurrency, and error-redaction tests: 12/12 passed.
- Final concurrency and timestamp tests: 7/7 passed.
- Issue API integration and concurrency: 14/14 passed.
- Comment API integration: 16/16 passed.

### Frontend Verification
- Login, logout, and session persistence: manually verified.
- Project creation and duplicate-key validation: manually verified.
- Issue creation and status lifecycle: manually verified.
- Comment creation and persistence: manually verified.
- Issue assignment and unassignment: manually verified.
- Production build: successful.

### Outstanding Testing
- Automated frontend tests.
- End-to-end regression tests.
- Responsive and cross-browser testing.
- Root npm test script configuration.

## 6. Final Outcome

BugTrack has progressed from initial project setup to a functional MERN application.

Implemented components include:
- Express and MongoDB backend.
- Authentication and session management.
- Project and team APIs.
- Issue management and workflow.
- Comments and activity logging.
- React frontend integration.
- Issue assignment and status management.

Core backend integration suites and important frontend workflows have been verified.

Further improvements and automated frontend testing remain documented as outstanding work.
### Activity 04 - Project Initialisation
- Created the BugTrack project directory.
- Created client, server and docs directories.
- Created README, development log, Code0 usage, testing and architecture documents.
- Created .gitignore.
- Initialised Git successfully.
- Verified repository root using git rev-parse.
- Verified all initial files using git status.
- Status: Completed.

### Activity 05 - Git Repository Verification
- Confirmed local Git repository path.
- Confirmed master branch.
- Confirmed initial files are available for tracking.
- Initial commit: 8530fa2 (successful).
- Status: Completed.


### Activity 06 - GitHub Repository Creation
- Created the public GitHub repository: labeequaw/Bugtrack.
- Repository URL: https://github.com/labeequaw/Bugtrack
- Visibility: Public.
- Status: Completed.

### Activity 07 - GitHub Remote Configuration and Push
- Renamed the local branch from master to main.
- Added the GitHub repository as remote origin.
- Verified fetch and push remote URLs.
- Successfully pushed the initial commit to GitHub.
- Commit: 8530fa2.
- Configured local main branch to track origin/main.
- Status: Completed.

## 7. Repository Status

- Local Git repository: Initialised.
- GitHub repository: Public.
- Remote: origin.
- Active branch: main.
- Latest README documentation update: 23f29d9.
- Latest CodeZero documentation update: 5f439fc.
- Previous push: Successful.
- Development and documentation: Ongoing.

### Activity 08 - CodeZero Repository Integration
- Opened the BugTrack project in VS Code.
- Added BugTrack to the CodeZero repository list.
- Verified that CodeZero recognised the BugTrack repository.
- Verified 6 indexed project files.
- AI Provider: Copilot.
- Model: Default.
- Agent: Code-Zero.
- Opened a new CodeZero session for BugTrack.
- Evidence: CodeZero repository integration screenshot.
- Status: Completed.


### Activity 09 - GitHub Copilot CLI Configuration
- Initial CodeZero attempt failed because GitHub Copilot CLI was unavailable.
- Installed GitHub Copilot CLI globally through npm.
- Verified CLI using copilot --version.
- Verified version: 1.0.128.
- Executed copilot login.
- Successfully authenticated with GitHub account labeequaw.
- Outcome: CLI installed and authenticated.
- Remaining verification: CodeZero session startup.
- Status: Completed with integration verification pending.

### Troubleshooting Record 01
- Issue: CodeZero reported that GitHub Copilot CLI was not installed or unavailable in PATH.
- Investigation: Checked CLI availability using copilot --version.
- Resolution: Installed the CLI and completed GitHub authentication.
- Verification: CLI returned version 1.0.128 and login reported successful authentication.

### Activity 10 - Copilot CLI Model Access Verification
- Refreshed GitHub Copilot CLI authentication.
- Successfully loaded available models.
- Copilot Fusion selected MAI Code 2 Flash.
- Sent test prompt: "Reply with only OK."
- Received expected response: "OK".
- Outcome: Independent Copilot CLI test successful.
- Status: Completed.

### Troubleshooting Record 02
- Issue: Copilot CLI returned HTTP 403 during model loading.
- Checked GitHub Copilot feature settings; Copilot CLI was enabled.
- Activated Copilot Free and refreshed CLI authentication.
- Verification: Model selection and prompt response succeeded.
- Status: Resolved for standalone CLI.

### Activity 11 - CodeZero AI Session Verification
- Restarted VS Code after Copilot authentication.
- Opened a new CodeZero session for BugTrack.
- Sent a test prompt requesting a response containing only OK.
- CodeZero successfully returned OK.
- Confirmed that CodeZero can communicate with the configured AI provider.
- Status: Completed.


### Activity 12 - Backend Package Initialisation
- Initialised the root npm package for the BugTrack monorepo.
- Installed Express, Mongoose, dotenv, CORS, cookie-parser,
  bcryptjs, jsonwebtoken, Helmet and express-rate-limit.
- Installed nodemon as a development dependency.
- Configured npm audit and attempted a non-forced vulnerability fix.
- Two moderate minimatch dependency vulnerabilities remain under investigation.
- Configured Git ignore verification for root and server environment files.
- Confirmed server/.env is ignored by Git.
- Status: Dependencies installed; security audit follow-up pending.

## Dependency Security Remediation — 17 December 2026
- Investigated two moderate npm audit findings involving minimatch.
- Identified minimatch as a transitive dependency of Nodemon 3.1.14.
- Avoided the potentially breaking `npm audit fix --force` operation.
- Removed Nodemon to eliminate the vulnerable dependency chain.
- Configured Node.js native watch mode for backend development.
- Updated the dev:server script to:
  node --watch server/src/server.js
- Verified the updated npm scripts.
- Ran npm audit: 0 vulnerabilities.
- Ran npm ls nodemon minimatch: no matching dependencies.
- Status: Dependency security remediation verified.

### Activity 13 - Backend Foundation Implementation
Date: 17 December 2026

- Created the backend directory structure under server/src.
- Created the Express application entry module: app.js.
- Created the backend startup module: server.js.
- Created the MongoDB connection module: config/db.js.
- Configured dotenv to load server/.env.
- Added Helmet security middleware.
- Configured CORS with credentials and the React client origin.
- Configured JSON and URL-encoded request parsing.
- Added cookie-parser middleware.
- Configured API rate limiting for /api routes.
- Added the GET /api/health endpoint.
- Configured Mongoose to connect to MongoDB Atlas.
- Configured the backend development script to use Node.js native watch mode.
- Updated express-rate-limit to use its named CommonJS export.
- Status: Backend foundation implemented and runtime verified.

### Activity 14 - MongoDB Atlas and Backend Runtime Verification
Date: 17 December 2026

- Investigated MongoDB Atlas connection failure caused by Node.js DNS resolution.
- Confirmed that Node.js initially used 127.0.0.1 as its DNS server.
- Confirmed that the Wi-Fi router DNS server successfully resolved Google and MongoDB Atlas SRV records.
- Identified Windows Internet Connection Sharing (SharedAccess) as the process associated with UDP port 53.
- Verified MongoDB Atlas connectivity using Mongoose with an explicit DNS resolver.
- Added configurable DNS_SERVERS environment configuration for local development.
- Configured server.js to apply the optional DNS server override before database connection.
- Started the backend using npm run dev:server.
- Verified successful MongoDB Atlas connection.
- Verified Express API startup on port 5000.
- Verified the development environment configuration.
- Tested GET /api/health using Invoke-RestMethod.
- Received success: true and the expected API-running message.
- Corrected the express-rate-limit deprecated default-export usage.
- Verified successful automatic backend restart without the deprecation warning.
- Status: Backend startup, MongoDB connectivity and health endpoint verified.

### Troubleshooting Record 03 - Node.js DNS Resolution
- Issue: MongoDB Atlas connection failed with querySrv ECONNREFUSED.
- Investigation: Compared Windows DNS resolution with Node.js DNS resolution.
- Finding: Windows DNS resolution worked, while Node.js default DNS resolution failed.
- Finding: Node.js reported 127.0.0.1 as its configured DNS server.
- Verification: Explicitly setting the router DNS server in a temporary Node.js process resolved Atlas SRV records.
- Verification: Mongoose successfully connected to MongoDB Atlas using that resolver.
- Resolution for local development: Added configurable DNS_SERVERS support to server.js and server/.env.
- Status: Local development workaround implemented and backend connection verified.

### Activity 15 - Task 1: Projects and Team Management APIs
Date: 17 December 2026

- Preserved the existing authentication implementation (`authController.js`, `authMiddleware.js`, `authRoutes.js`).
- Extended `server/src/models/Activity.js` `action` enum with `project_updated`, `project_archived`, `member_role_updated`, and `member_removed`.
- Added `server/src/utils/projectKey.js` to validate and auto-generate unique 2-10 character uppercase alphanumeric project keys.
- Added `server/src/utils/formatters.js` to format user summaries without exposing sensitive fields such as `passwordHash`.
- Added `server/src/services/activityService.js` to record project and team activity logs.
- Added `server/src/middleware/projectMiddleware.js` (`requireProjectAccess`) to validate project IDs, verify project membership, and enforce project-level roles (`admin`, `tester`, `developer`).
- Implemented `server/src/controllers/projectController.js` (`createProject`, `listProjects`, `getProject`, `updateProject`, `archiveProject`, `listProjectActivities`).
- Implemented `server/src/controllers/projectMemberController.js` (`listMembers`, `addMember`, `updateMemberRole`, `removeMember`) with duplicate-membership prevention and last-admin demotion/removal safeguards.
- Created `server/src/routes/projectRoutes.js` and mounted `/api/projects` in `server/src/app.js` alongside JSON 404 and centralized error-handling middleware.
- Verified all 32 end-to-end HTTP + MongoDB Atlas integration checks via a temporary verification script and cleaned up synthetic test records.
- Status: Task 1 implemented and integration-verified; issue management and frontend UI remain pending.

### Activity 16 - Task 1 Code Review Fixes (Transactions, Concurrency, and Error Redaction)
Date: 17 December 2026

- Added `server/src/utils/errors.js` (`AppError` for client-safe 4xx errors) and `server/src/utils/transaction.js` (`runInTransaction` using Mongoose `session.withTransaction` on MongoDB Atlas).
- Updated `server/src/app.js` error handler to log full unexpected errors on the server while always returning a generic `"Internal server error."` message on HTTP 500, preserving safe client messages for `AppError`, `ValidationError`, `CastError`, duplicate-key (`11000`), and malformed JSON errors.
- Updated `server/src/services/activityService.js` and `server/src/utils/projectKey.js` to accept Mongoose `session` so project/member writes and `Activity` writes commit or roll back atomically without swallowing errors.
- Updated `server/src/controllers/projectController.js` (`createProject`, `updateProject`, `archiveProject`) and `server/src/controllers/projectMemberController.js` (`addMember`, `updateMemberRole`, `removeMember`) to run inside MongoDB ACID transactions.
- Serialized concurrent admin demotions/removals in `updateMemberRole` and `removeMember` by acquiring a write lock on the active parent `Project` document inside the transaction (`findOneAndUpdate` with `returnDocument: "after"`), preventing write-skew zero-admin races.
- Verified with syntax checks (`node --check`), the 32-check Task 1 integration suite, and a 12-check concurrency, transaction rollback, and 500-error redaction suite against MongoDB Atlas.
- Status: Review fixes implemented and verified; issue management and frontend UI remain pending.

### Activity 17 - Final Task 1 Concurrency and Timestamp Correction
Date: 17 December 2026

- Updated `addMember` in `server/src/controllers/projectMemberController.js` to acquire `lockActiveProjectForMemberChange` inside the MongoDB transaction, preventing member additions from committing after a concurrent `archiveProject` transaction.
- Updated `lockActiveProjectForMemberChange` to pass `timestamps: false` on its lock-only `Project.findOneAndUpdate` (`$inc: { __v: 1 }`), preventing internal lock increments from altering `project.updatedAt`.
- Re-ran syntax checks (`node --check`), a 7-check final concurrency and timestamp-preservation suite, the 32-check Task 1 integration suite, and the 12-check review-fix suite against MongoDB Atlas (all passed).
- Status: Task 1 concurrency and timestamp corrections verified; issue management and frontend UI remain pending.

### Activity 18 - Task 2: Issue Management Backend
Date: 17 December 2026

- Added `issueCounter` to `server/src/models/Project.js` (`default: 0`) for atomic, concurrency-safe per-project issue numbering inside transactions with `timestamps: false`.
- Updated `server/src/models/Issue.js` with `issueKey` (`PROJECTKEY-NUMBER`), `resolutionNote`, unique `{ project, issueKey }` index, and query indexes `{ project, status, createdAt }` and `{ project, assignee }`.
- Extended `server/src/models/Activity.js` `action` enum with `issue_assigned` and `issue_status_changed` while preserving existing action values.
- Created `server/src/utils/issueWorkflow.js` to enforce valid status transitions (`open -> in_progress -> in_review -> resolved` and `in_review -> in_progress` with required `resolutionNote` and `tester`/`admin` role restriction), date/label/enum parsing, and clear validation errors.
- Implemented `server/src/controllers/issueController.js` (`createIssue`, `listIssues`, `getIssue`, `updateIssue`, `assignIssue`) with project isolation, filtering, regex-safe search across `issueKey`/`title`/`description`, pagination, sorting, active-member assignment checks, and transactional `Activity` logging.
- Created `server/src/routes/issueRoutes.js` and mounted it at `/:projectId/issues` in `server/src/routes/projectRoutes.js`.
- Verified with syntax checks (`node --check`), a 13-check Task 2 integration and concurrency suite (including 5x concurrent issue creation and transaction rollback checks), and full re-runs of the 32-check Task 1 regression suite and 7-check final concurrency/timestamp suite against MongoDB Atlas.
- Status: Task 2 issue management APIs implemented and integration-verified; comments and React frontend UI remain pending.

### Activity 19 - Issue Permission Hardening
Date: 18 December 2026

- Added `validateIssueUpdatePermissions` in `server/src/utils/issueWorkflow.js` and wired it into `updateIssue` in `server/src/controllers/issueController.js` so developers:
  - can update only issues assigned to them (`403` otherwise),
  - cannot modify `resolved` issues (`403`), and
  - cannot modify or clear `resolutionNote` (`403`).
- Restricted setting non-empty `resolutionNote` during `createIssue` to project `admin` and `tester` roles (`403` for `developer`).
- Verified that admins and testers can update metadata (including `resolutionNote`, `priority`, and `labels`) on `resolved` issues without implicitly reopening them, while any status transition out of `resolved` remains rejected (`400`) by `issueWorkflow.js`.
- Updated the permission matrix and testing logs in `README.md`, `ARCHITECTURE.md`, and `TESTING.md`.
- Executed syntax checks (`2/2`), the 14-check Issue Integration & Concurrency Suite (`14/14`), and all Task 1 regression suites (`32/32`, `12/12`, `7/7`) against MongoDB Atlas with synthetic test data cleaned up.
- Status: Task 2 permission hardening verified; comments and frontend UI remain pending.

### Activity 20 - Task 3: Comments API Implementation and Integration Verification
Date: 18 December 2026

- Implemented `server/src/models/Comment.js` with project, issue, author, and content references, content constraints, timestamps, and query indexes.
- Extended `server/src/models/Activity.js` with `comment_added`, `comment_updated`, and `comment_deleted` actions.
- Implemented `server/src/controllers/commentController.js` with comment listing, creation, editing, and deletion.
- Added project- and issue-scoped comment routes in `server/src/routes/issueRoutes.js`.
- Enforced project membership, author-only editing, author-or-admin deletion, content validation, pagination validation, and active-project mutation restrictions.
- Used MongoDB transactions for comment mutations and corresponding activity records.
- Added `scripts/verify_comments_api.js` as a reusable integration verification script.
- Executed the script against the backend and MongoDB Atlas. All 16 checks passed, covering authentication, membership isolation, creation, validation, pagination, edit/delete authorization, activity records, and deletion persistence.
- Status: Comments API implemented and integration-verified (16/16). React frontend, frontend integration, dedicated transaction/archival edge-case tests, and npm test-runner configuration remain pending.
### Activity 21 - React Frontend Integration: Issue Details, Comments, and Assignment
Date: 18 December 2026

- Integrated the React frontend with the existing authentication, project, issue, and comment APIs through `client/src/api.js`.
- Implemented the issue workspace with issue listing, issue creation, status updates, and issue detail viewing.
- Implemented the issue discussion interface, including comment submission and display.
- Integrated project member retrieval and issue assignment/unassignment using the existing backend assignment endpoint.
- Added assignment controls to the issue details panel, including member selection and save feedback.
- Verified manually in the browser:
  - Created and viewed an issue (BT-1).
  - Updated its status to `in_progress` and confirmed the status persisted after refresh.
  - Opened the issue details panel.
  - Posted a comment and confirmed it remained visible after refresh.
  - Loaded project members in the assignment dropdown.
  - Assigned the issue to Labeequa Waheed and confirmed the assignment persisted after refresh.
  - Unassigned the issue and confirmed the unassigned state persisted after refresh.
- Ran `npm run build` in the client directory. Vite production build completed successfully (37 modules transformed).
- Status: Core issue, comment, assignment, login, logout, and session persistence workflows manually verified. Dedicated frontend automated tests, responsive testing, and final end-to-end regression testing remain pending.
### Activity 22 - Authentication and Session Persistence Verification

**Date:** 18 December 2026

### Work Completed
- Tested login using an existing BugTrack account.
- Verified successful redirection to the dashboard after login.
- Tested logout and verified redirection to the login screen.
- Refreshed the browser while authenticated and confirmed that the session was restored.
- Refreshed the browser after logout and confirmed that the user remained unauthenticated.
- Updated `TESTING.md` with the authentication test results.

### Verification Results
All four manual authentication scenarios passed.

### Status
Completed — manual browser verification.
### Activity 23 - Issue Lifecycle and Status Persistence Verification

**Date:** 18 December 2026

### Work Completed
- Opened the BugTrack Development project.
- Tested the transition from Open to In Progress.
- Tested the transition from In Progress to In Review.
- Tested the transition from In Review to Resolved.
- Refreshed the browser and confirmed that the Resolved status persisted.
- Updated TESTING.md with the manual issue workflow test results.

### Verification Results
All tested issue status transitions passed manual browser verification.

### Status
Completed — manual browser verification.
### Activity 24 - Comment Workflow Manual Verification

**Date:** 18 December 2026

### Work Completed
- Tested empty comment submission and confirmed that it is blocked.
- Observed that empty comment submission does not display a validation message.
- Submitted a valid comment successfully.
- Verified that the comment appears in the issue discussion.
- Refreshed the browser and confirmed that the comment persists.
- Updated TESTING.md with the manual comment test results.

### Verification Results
Valid comment creation and persistence passed manual browser verification.
Empty comment submission was blocked, with an improvement identified for user-facing validation feedback.

### Status
Completed — manual browser verification.
### Activity 25 - Project Creation and Persistence Verification

**Date:** 18 December 2026

### Work Completed
- Tested project creation with empty required fields.
- Verified that empty project name and project key are rejected.
- Tested project key validation using a one-character key.
- Created a project named Quality Assurance Test with project key QA.
- Refreshed the browser and confirmed that the project remained visible.
- Updated TESTING.md with the manual project management test results.

### Verification Results
All four project creation and persistence scenarios passed manual browser verification.

### Status
Completed — manual browser verification.
### Activity 26 - Assignment, Project Validation, and Production Build Verification
**Date:** 18 December 2026

### Work Completed
- Tested duplicate project key validation and confirmed duplicate keys are rejected.
- Assigned BT-1 to a project member and verified the selected assignee.
- Unassigned BT-1 and verified that the assignee was cleared.
- Ran `npm run build` in the client directory.
- Confirmed that the Vite production build completed successfully with 37 modules transformed.
- Updated TESTING.md with the additional verification results.

### Verification Results
- Duplicate project key validation: PASS.
- Issue assignment: PASS.
- Issue unassignment: PASS.
- Frontend production build: PASS.

### Remaining Work
- Dedicated frontend search and additional issue filters.
- Frontend project member management interface.
- Improved validation feedback for empty comments.
- Responsive testing and final end-to-end regression testing.

### Status
Completed — manual browser verification and successful production build.
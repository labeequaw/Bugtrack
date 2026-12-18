# BugTrack - Testing & Verification Log

## Dependency Security Verification - 17 December 2026

| Check | Result |
|---|---|
| npm audit | Passed - 0 vulnerabilities |
| npm ls nodemon minimatch | Passed - neither dependency present |
| npm pkg get scripts | Passed - native Node.js watch script configured |

Note: These checks verify dependency security and development-script
configuration. They do not constitute backend functional tests.

## Backend Runtime Verification - 17 December 2026

| Test | Method | Expected result | Observed result |
|---|---|---|---|
| Environment loading | Start backend with npm run dev:server | Environment variables loaded | Passed |
| MongoDB Atlas connection | Mongoose connection during startup | Database connection successful | Passed |
| Express startup | npm run dev:server | API starts on port 5000 | Passed |
| Health endpoint | GET /api/health | HTTP 200 and success: true | Passed |
| Rate-limit export cleanup | Restart backend after named-export change | No deprecation warning | Passed |

### DNS Troubleshooting Verification

| Test | Result |
|---|---|
| Windows Atlas SRV lookup | Passed |
| Node.js default DNS lookup | Failed |
| Node.js lookup using router DNS | Passed |
| Mongoose connection using router DNS | Passed |
| Backend startup with configured DNS override | Passed |

## Projects and Team Management API Verification - 17 December 2026

Executed an end-to-end HTTP integration script against the Express application
(`server/src/app.js`) connected to MongoDB Atlas
(`ac-oo8iuc7-shard-00-01.yaimlhf.mongodb.net`), with synthetic test records
cleaned up in a `finally` block after execution.

| Area | Checks Executed | Result |
|---|---|---|
| Health & Auth baseline | `GET /api/health` (200), `POST /api/auth/register` (201), `GET /api/auth/me` (200), unauthenticated `GET /api/projects` (401) | Passed (4/4) |
| Project creation & keys | Invalid name rejection (400), auto-generated uppercase key (`BC`), collision-safe unique auto-key (`BC2`), explicit key normalization (201), duplicate explicit key rejection (409) | Passed (5/5) |
| Project access & details | Creator list (3 projects), non-member list (0 projects), non-member `GET /api/projects/:projectId` (403), invalid ObjectId (400) | Passed (4/4) |
| Project updates & archiving | Non-admin update rejected (403), admin update (200), archive project (200), update on archived project rejected (400), `GET /api/projects?status=archived` filter (200) | Passed (5/5) |
| Team membership & roles | Add tester (201, `passwordHash` omitted), duplicate member rejected (409), add developer (201), global `User.role` preserved (`developer`), member list access (200), non-admin add rejected (403) | Passed (6/6) |
| Last-admin safeguards & removal | Last-admin demotion blocked (400), last-admin removal blocked (400), promote second admin (200), demote second admin (200), remove tester (200), removed member loses project access (403) | Passed (6/6) |
| Activity & error handling | `GET /api/projects/:projectId/activities` includes `project_created`, `project_updated`, `member_added`, `member_role_updated`, `member_removed` (200); unmatched route returns JSON 404 | Passed (2/2) |

Total integration checks executed: **32 passed, 0 failed**.

## Task 1 Review Fixes Verification - 17 December 2026

Re-executed after applying transaction, concurrency, and 500 error-redaction fixes against MongoDB Atlas (`ac-oo8iuc7-shard-00-00.yaimlhf.mongodb.net` / `02`):

| Suite | Checks Executed | Result |
|---|---|---|
| Syntax checks (`node --check`) | `app.js`, `errors.js`, `transaction.js`, `projectKey.js`, `activityService.js`, `projectController.js`, `projectMemberController.js` | Passed (7/7) |
| Task 1 Regression Suite | Full 32-check HTTP + Atlas integration suite | Passed (32/32) |
| Error Redaction & Parsing | Malformed JSON (`400`), simulated unexpected controller failure (`500` returns `"Internal server error."` without leaking internal message) | Passed (2/2) |
| Transaction Rollback | Simulated `Activity.save` failure during `createProject` (no orphan `Project`/`ProjectMember`), `updateProject` (project unchanged), and `removeMember` (member retained) | Passed (3/3) |
| Concurrent Last-Admin Races | Simultaneous `Promise.all` demote+demote (`200/400`), demote+remove (`200/400`), and remove+remove (`200/400`) across 2 project admins; verified 1 admin remains after each | Passed (3/3) |
| Regression & Audit Check | Non-member `403`, non-admin `403`, update, archive, and all 6 project/member `Activity` action types | Passed (4/4) |

## Final Task 1 Concurrency & Timestamp Verification - 17 December 2026

Re-executed after updating `addMember` and `lockActiveProjectForMemberChange` in `server/src/controllers/projectMemberController.js` against MongoDB Atlas (`ac-oo8iuc7-shard-00-00.yaimlhf.mongodb.net` / `01`):

| Suite | Checks Executed | Result |
|---|---|---|
| Syntax check (`node --check`) | `server/src/controllers/projectMemberController.js` | Passed (1/1) |
| Timestamp preservation | Confirmed `project.updatedAt` remains unchanged after `addMember` (`201`), `updateMemberRole` (`200`), and `removeMember` (`200`) | Passed (3/3) |
| Atomic add-member rollback | Simulated `Activity.save` failure during `addMember` (`500`); confirmed no `ProjectMember` persisted | Passed (1/1) |
| Concurrent archive vs. add-member | Deterministic lock-overlap test (`200`/`400`, zero member added) plus 3 simultaneous `Promise.all` runs (`200`/`201\|400` consistent with DB state) | Passed (2/2) |
| Archived project add-member guard | Verified `addMember` to an archived project returns `400` (`"Cannot add members to an archived project."`) | Passed (1/1) |
| Task 1 & Review Regression Re-runs | Re-executed 32-check Task 1 suite (`32/32`) and 12-check review-fix suite (`12/12`) post-edit | Passed (44/44) |

## Task 2: Issue Management Backend Verification - 17 December 2026

Executed against the Express application connected to MongoDB Atlas (`ac-oo8iuc7-shard-00-00.yaimlhf.mongodb.net` / `02`), with synthetic test records deleted in `finally`:

| Suite | Checks Executed | Result |
|---|---|---|
| Syntax checks (`node --check`) | `Project.js`, `Issue.js`, `Activity.js`, `issueWorkflow.js`, `issueController.js`, `issueRoutes.js`, `projectRoutes.js` | Passed (7/7) |
| Auth & Project Isolation | Unauthenticated (`401`), non-member (`403`), cross-project `GET /issues/:issueId` (`404`) | Passed (3/3) |
| Issue Creation & Concurrency | Dev initial-assign blocked (`403`), non-open initial status rejected (`400`), 5x simultaneous `POST /issues` allocating unique keys `1..5` without changing `project.updatedAt`, concurrent `archiveProject` + `createIssue` (`200`/`201\|400`), archived guard (`400`) | Passed (5/5) |
| Listing, Search, Pagination | Filters (`type`, `priority`, `assignee`, `assignee=unassigned`), regex-safe search (`issueKey`, `title`, `description`), `page`/`limit` pagination, `oldest` sort, invalid `page=0` (`400`) | Passed (2/2) |
| Assignment & Workflow RBAC | `admin`/`tester` assign (`200`) & unassign (`200`), `developer` assign denied (`403`), non-member/inactive assignee blocked (`400`), unassigned/other-dev edit blocked (`403`), `open -> in_progress -> in_review` by assigned dev, dev blocked from resolving (`403`), invalid jump `open -> resolved` (`400`), rejection `in_review -> in_progress` requires non-empty `resolutionNote` (`400` without / `200` with), tester resolve (`200`), `resolved` reopen blocked (`400`) | Passed (3/3) |
| Atomic Rollback & Activity | Simulated `Activity.save` failure rolls back `createIssue` (`issueCounter` unchanged), `updateIssue`, and `assignIssue`; verified `issue_created`, `issue_updated`, `issue_assigned`, `issue_status_changed` in audit log | Passed (2/2) |
| Project/Team Regression Re-runs | Re-executed 32-check Task 1 integration suite (`32/32`) and 7-check final concurrency/timestamp suite (`7/7`) | Passed (39/39) |

## Issue Permission Hardening Verification - 18 December 2026

Re-executed after tightening `issueWorkflow.js` (`validateIssueUpdatePermissions`) and `issueController.js` against MongoDB Atlas (`ac-oo8iuc7-shard-00-00.yaimlhf.mongodb.net` / `01` / `02`):

| Suite | Checks Executed | Result |
|---|---|---|
| Syntax checks (`node --check`) | `server/src/utils/issueWorkflow.js`, `server/src/controllers/issueController.js` | Passed (2/2) |
| Issue Integration & Concurrency Suite | All 14 checks, including developer `resolutionNote` block on create/update (`403`), combined field + unauthorized status rejection (`403` atomic), developer blocked on `resolved` issues (`403`), admin metadata correction on `resolved` issues without reopening (`200`), combined metadata + status rejection by tester (`200`), 5x concurrent issue creation, rollbacks, and audit logs | Passed (14/14) |
| Task 1 Regression Suites | `verify_projects_api.js` (`32/32`), `verify_review_fixes.js` (`12/12`), `verify_final_concurrency.js` (`7/7`) | Passed (51/51) |

### Current Testing Scope

**Verified:**
- Dependency audit and dependency-tree checks.
- Backend process startup and MongoDB Atlas connectivity.
- Express health endpoint.
- Registration and `GET /api/auth/me` cookie session behavior (tested as part of integration runs).
- Project management APIs, key generation, project-level RBAC, archiving, JSON 404 handling, and 500 error redaction.
- Project team management APIs, duplicate checks, atomic transactions, and concurrency-safe last-admin safeguards.
- Issue management APIs, atomic issue numbering, filtering/search/pagination, role-based workflow transitions, rejection explanation validation, and atomic activity logging.
- Comments API authentication, membership isolation, creation, validation, pagination, edit/delete authorization, activity logging, and deletion persistence (16/16 integration checks).
- React frontend production build using `npm run build` (37 modules transformed).
- Manual browser verification of issue creation, issue detail viewing, and status updates.
- Manual browser verification of comment creation and persistence after refresh.
- Manual browser verification of issue assignment and unassignment, including persistence after refresh.

**Not yet verified / pending:**
- Dedicated automated integration checks for `POST /api/auth/login` and `POST /api/auth/logout` (manual browser login/logout verification has passed).
- Persistent unit/integration test runner configured through `npm test`.
- Automated React frontend tests.
- Dedicated comment transaction rollback and archived-project mutation integration checks.
- Comprehensive end-to-end regression testing across all frontend and backend workflows.
- Responsive layout testing across different screen sizes and browsers.
### Authentication - Manual Frontend Verification
Date: 18 December 2026

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Login using existing account credentials | User is redirected to the dashboard | Dashboard opened successfully | PASS |
| Logout from the application | User is returned to the login screen | Login screen displayed | PASS |
| Refresh while authenticated | Existing session is restored | Dashboard displayed without requiring login | PASS |
| Refresh after logout | User remains unauthenticated | Login screen remained displayed | PASS |

All four authentication scenarios passed manual browser verification.
### Issue Workflow — Manual Frontend Verification

Date: 18 December 2026

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Change issue from Open to In Progress | Status updates successfully | Updated successfully | PASS |
| Change issue from In Progress to In Review | Status updates successfully | Updated successfully | PASS |
| Change issue from In Review to Resolved | Status updates successfully | Updated successfully | PASS |
| Refresh after resolving an issue | Resolved status persists | Resolved status remained after refresh | PASS |

The complete issue lifecycle was manually verified through the browser.
### Comments — Manual Frontend Verification

Date: 18 December 2026

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Submit an empty comment | Submission is blocked | Submission was blocked; no validation message appeared | PASS |
| Submit a valid comment | Comment is created and displayed | Comment appeared successfully | PASS |
| Refresh after submitting a comment | Comment persists | Comment remained visible after refresh | PASS |

Note: Empty comment validation would benefit from clearer user-facing feedback.
### Project Management — Manual Frontend Verification

Date: 18 December 2026

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Submit empty project name and key | Submission is blocked with validation | Validation message displayed | PASS |
| Submit a one-character project key | Submission is rejected | Validation message displayed | PASS |
| Create project with valid name and key | Project is created | Quality Assurance Test (QA) created successfully | PASS |
| Refresh after project creation | Project remains visible | Project remained visible after refresh | PASS |

Project creation and persistence were manually verified through the browser.
### Additional Project and Assignment Verification

Date: 18 December 2026

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Create another project using an existing key | Duplicate key is rejected | Error: A project with this key already exists | PASS |
| Assign an issue to a project member | Selected assignee is saved | Assignee displayed correctly | PASS |
| Unassign an issue | Assignee is cleared | Issue displayed as Unassigned | PASS |

### Production Build Verification

Date: 18 December 2026

- Executed `npm run build` inside the client directory.
- Vite production build completed successfully.
- 37 modules transformed.
- JavaScript bundle: 245.57 kB (74.69 kB gzipped).
- CSS bundle: 14.92 kB (3.86 kB gzipped).

**Result:** PASS
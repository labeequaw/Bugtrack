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

### Current Testing Scope

Verified:
- Dependency audit and dependency-tree checks.
- Backend process startup and MongoDB Atlas connectivity.
- Express health endpoint.
- Registration and `GET /api/auth/me` cookie session behavior (tested as part of Task 1 integration runs).
- Project management APIs (`/api/projects/*`), key generation, project-level RBAC, archiving, JSON 404 handling, and 500 error redaction.
- Project team management APIs (`/api/projects/:projectId/members/*`), duplicate checks, atomic transactions, and concurrency-safe last-admin safeguards.
- Atomic `Activity` audit creation and rollback on project and member mutations.

Not yet verified / pending implementation:
- `POST /api/auth/login` and `POST /api/auth/logout` integration checks.
- Issue management APIs (not yet implemented).
- Comment APIs (not yet implemented).
- Persistent unit/integration test suite configured in `package.json` (`npm test`).
- React frontend and frontend-to-backend integration.
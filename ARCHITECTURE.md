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

server/
  .env
  src/
    app.js
    server.js
    config/
      db.js
    controllers/
    middleware/
    models/
    routes/
    services/
    utils/

### Implemented modules

- server.js: Loads environment configuration, applies the optional
  DNS override, connects to MongoDB and starts the HTTP server.
- app.js: Configures Express, security middleware, request parsing,
  CORS, rate limiting and the health endpoint.
- config/db.js: Establishes the MongoDB connection using Mongoose.

### Planned modules

- models/: MongoDB/Mongoose schemas.
- controllers/: Request handling and response generation.
- routes/: REST API route definitions.
- middleware/: Authentication, authorization and validation.
- services/: Business logic.
- utils/: Shared utility functions.

These modules are planned and are not yet implemented.

## 5. Security Design

- Environment-specific configuration is stored in server/.env.
- Environment files are excluded from Git.
- Helmet provides HTTP security headers.
- CORS is configured for the frontend origin.
- API requests are rate-limited.
- Cookie parsing is enabled for future cookie-based authentication.
- Password hashing and JWT authentication are planned.
- Authorization will be enforced by backend middleware.

## 6. Database Design - Planned

The planned MongoDB collections are:

- users
- projects
- project_members
- issues
- comments
- activities

Project membership will support project-specific access control.

Issue records will support assignment, severity, priority and lifecycle
tracking.

Comments and activities will provide discussion and audit history.

The schemas and relationships are subject to implementation and testing.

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
- Express application foundation.
- MongoDB Atlas connection.
- Environment configuration.
- Security and request middleware.
- API rate limiting.
- Health endpoint.
- Backend runtime startup.

Pending:
- Database models.
- Authentication and authorization.
- Project management APIs.
- Issue management APIs.
- Comments and activity history.
- React frontend.
- Automated backend and frontend tests.

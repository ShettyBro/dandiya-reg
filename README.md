# Dandiya Night 2026

A web-based event registration and management platform for Dandiya Night 2026 (Sahitya Club, Acharya Institute of Technology). The system brings participant registration, identity and payment verification, digital entry passes, and QR-based attendance management into one application.

**Live Site:** https://dandiya.acharyahabba.com/  
**Repository:** https://github.com/ShettyBro/dandiya-reg  
**Production Metrics:** 3,000+ registrations · ₹4.53 lakh+ in verified payments

---

## Screenshots

| | |
|---|---|
| ![Dandiya Night Screenshot 1](screenshots/1.png) | ![Dandiya Night Screenshot 2](screenshots/2.png) |
| ![Dandiya Night Screenshot 3](screenshots/3.png) | ![Dandiya Night Screenshot 4](screenshots/4.png) |
| ![Dandiya Night Screenshot 5](screenshots/5.png) | ![Dandiya Night Screenshot 6](screenshots/6.png) |

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Local development](#local-development)
- [Docker deployment](#docker-deployment)
- [Database](#database)
- [Testing](#testing)
- [Deployment overview](#deployment-overview)
- [Configuration](#configuration)
- [Security](#security)
- [Documentation](#documentation)
- [License](#license)

---

## Overview

Dandiya Night 2026 supports the event-registration and entry-management lifecycle. Participants can submit registration details and supporting files, check registration status, and retrieve their digital pass when eligible. Authorized staff can review registrations and payments, manage event operations, and record attendance using QR codes.

The application has separate interfaces for public participants and operational roles, including administrators, finance staff, identity-verification staff, volunteers, and help-desk operators.

## Features

### Public website and registration

- Event landing page and photo gallery.
- Responsive, mobile-first registration experience.
- Registration flows for the participant categories enabled by event configuration.
- Participant details and photograph submission.
- Supporting-document and payment-proof uploads where required by the selected registration flow.
- Registration status lookup.
- Digital pass retrieval and QR pass download.
- Event terms and guidelines.

### Registration and verification

- Registration-category availability controls.
- Identity review workflows.
- Payment review and approval workflows.
- Approval and rejection handling.
- Registration uniqueness checks.
- Registration status management.

### Administration

- Event dashboard and registration overview.
- Registration search and management.
- Identity-verification management.
- Payment-verification management.
- Volunteer and staff account management.
- Staff credential management.
- Event settings and registration controls.
- CSV exports.
- Audit logs and operational logs.

### Finance

- Dedicated finance interface.
- Payment review queue.
- Payment approval and rejection workflows.
- ERP transaction support.

### Volunteer and attendance operations

- Installable Progressive Web App (PWA).
- Camera-based QR scanning.
- Gate-aware attendance recording.
- Duplicate-entry prevention.
- Team Leader-authorized override workflows.

### Help desk

- Registration lookup.
- Payment and ERP transaction assistance.
- Walk-in registration support for eligible workflows.

### Email notifications

- Transactional email delivery through Brevo.
- Database-backed email job outbox.
- Separate background worker for email processing.

> The availability of individual registration categories and operational actions can depend on event configuration and staff permissions.

---

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Frontend build tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Animation | Motion |
| Backend runtime | Node.js 22+ |
| Backend framework | Express 5 |
| Backend language | TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Request validation | Zod |
| Password hashing | Argon2id |
| Object storage | Cloudflare R2 |
| Transactional email | Brevo API |
| Containerization | Docker |
| Frontend hosting | Vercel |
| Reverse proxy | Caddy |
| Secure ingress | Cloudflare Tunnel |

---

## Architecture

The frontend and backend are deployed independently. The frontend communicates with the backend through HTTP APIs.

```text
                   Participants and Staff
                            |
                            v
                   React + Vite Frontend
                         (web/)
                            |
                         HTTPS/API
                            |
                            v
                   Express Backend API
                        (server/)
                            |
          +-----------------+-----------------+
          |                 |                 |
          v                 v                 v
   PostgreSQL DB       Cloudflare R2      Email Outbox
     (Neon)             (Private)          (Database)
                                               |
                                               v
                                         Email Worker
                                               |
                                               v
                                         Brevo API
```

### Frontend

The `web/` directory contains the React application, including:

- Public landing and registration pages.
- Registration status and pass pages.
- Administration interface.
- Finance interface.
- Identity-verification interface.
- Help-desk interface.
- Volunteer interface and QR scanner.
- Shared components, API utilities, authentication hooks, and PWA support.

The frontend is designed to be deployed independently from the backend.

### Backend API

The `server/` directory contains the Express application. Its modules cover:

- Authentication and authorization.
- Event configuration.
- Registration and identity review.
- Payment processing and verification.
- Digital passes and QR credentials.
- QR image and PDF downloads.
- Attendance.
- Volunteer operations.
- Help-desk operations and walk-in registration.
- Administration, exports, and audit logs.
- Email job management.

### Database

The application uses PostgreSQL, with Prisma managing schema access and migrations. The database stores application records such as event configuration, registrations, payment and verification data, staff accounts, credentials, attendance, email jobs, and audit information.

### Object storage

Cloudflare R2 is used for uploaded files. The application uses presigned URLs so that eligible clients can upload directly to storage and authorized staff can access files through time-limited download URLs. The bucket is intended to remain private.

### Email worker

Email delivery is separated from normal API request handling. The API records email jobs in a database-backed outbox, and a separate worker process processes those jobs through the Brevo Transactional API.

### Deployment processes

The production Docker image supports two process commands:

- API: `node dist/app/server.js`
- Email worker: `node dist/jobs/email.worker.js`

These are run as separate containers or processes.

---

## Repository structure

```text
dandiya-reg/
├── README.md
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── Caddyfile.example
├── cloudflared.config.example.yml
│
├── scripts/
│   ├── auto-deploy.sh
│   └── healthcheck.sh
│
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── app/
│   │   ├── db/
│   │   ├── jobs/
│   │   ├── lib/
│   │   └── modules/
│   └── tests/
│
└── web/
    ├── public/
    ├── scripts/
    └── src/
        ├── components/
        ├── lib/
        ├── routes/
        └── tests/
```

The tree above is a high-level overview. See the source directories for the complete implementation.

---

## Prerequisites

For local development:

- Node.js 22 or later.
- npm.
- Access to a PostgreSQL database.
- Backend and frontend environment configuration.

For the containerized backend stack:

- Docker.
- Docker Compose.
- A configured `server/.env` file.

External integrations require their own accounts and credentials, including PostgreSQL, Cloudflare R2, and Brevo.

---

## Local development

### 1. Clone the repository

```bash
git clone https://github.com/ShettyBro/dandiya-reg.git
cd dandiya-reg
```

### 2. Configure and start the backend

```bash
cd server
npm install
cp ../.env.example .env
```

Fill in the required values in `server/.env`. Do not commit this file.

Generate the Prisma client:

```bash
npm run prisma:generate
```

Start the backend development server:

```bash
npm run dev
```

The backend is configured to listen on port `3000` by default, subject to the `PORT` environment variable.

### 3. Configure and start the frontend

Open another terminal:

```bash
cd web
npm install
```

Configure the frontend environment using `web/.env.example`. Set the API base URL to the backend address used by your local environment.

Start the frontend development server:

```bash
npm run dev
```

The Vite development server normally uses port `5173`.

---

## Docker deployment

The root `docker-compose.yml` defines separate `api` and `worker` services built from the repository's `Dockerfile`.

Before starting the stack, configure `server/.env` with the required production values.

Build and start:

```bash
docker compose up -d --build
```

Check service status:

```bash
docker compose ps
```

View API logs:

```bash
docker compose logs -f api
```

View worker logs:

```bash
docker compose logs -f worker
```

Stop the services:

```bash
docker compose down
```

The Compose configuration expects an external Docker network named `proxy` for the reverse-proxy connection. Create and configure that network as part of the host setup before starting the stack.

Caddy and Cloudflare Tunnel are configured separately using the example configuration files in the repository. Review and adapt those files for the hostnames, tunnel, network, and infrastructure in your environment.

---

## Database

The database schema is maintained in:

```text
server/prisma/schema.prisma
```

Committed migrations are stored in:

```text
server/prisma/migrations/
```

The project uses a hosted PostgreSQL database. There is no local PostgreSQL service defined in the supplied Docker Compose configuration.

Use the Prisma scripts declared in `server/package.json` for schema generation, migration, and seeding. For production, apply reviewed and committed migrations as part of a controlled release process. Do not assume that starting the API automatically applies database migrations.

---

## Testing

Backend and frontend tests are maintained separately.

### Backend tests

```bash
cd server
npm test
```

### Frontend tests

```bash
cd web
npm test
```

The backend test suite includes tests for areas such as authentication, registration, payments, attendance, authorization, email processing, QR credentials, rate limiting, and health checks.

Some tests may require database access, external-service credentials, or dedicated test configuration. Review the test setup and environment requirements before running them against any shared or production system.

---

## Deployment overview

The application supports independently deployed frontend and backend components.

### Frontend

The `web/` application can be built for production with:

```bash
cd web
npm run build
```

The repository includes Vercel configuration in `web/vercel.json`. Configure the production API URL and required frontend environment variables in the hosting provider.

### Backend

The backend is packaged using the root `Dockerfile`. The same image can run the API and email worker using their respective process commands.

### Self-hosted deployment

The repository includes example configuration for:

- Docker Compose services.
- Caddy reverse proxy.
- Cloudflare Tunnel ingress.
- Deployment and health-check scripts.

The example files are templates. Update hostnames, tunnel identifiers, credentials, network settings, and environment variables before use.

---

## Configuration

The root `.env.example` documents the backend environment contract. The frontend also has a separate `web/.env.example` file.

Important backend configuration groups include:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Runtime environment |
| `PORT` | API listening port |
| `DATABASE_URL` | PostgreSQL connection URL |
| `DIRECT_URL` | Direct database connection URL |
| `R2_ACCOUNT_ID` | Cloudflare account identifier |
| `R2_BUCKET_NAME` | R2 bucket name |
| `R2_ENDPOINT` | R2 S3-compatible endpoint |
| `R2_ACCESS_KEY_ID` | R2 access key |
| `R2_SECRET_ACCESS_KEY` | R2 secret key |
| `R2_PRESIGN_UPLOAD_TTL` | Presigned upload URL lifetime |
| `R2_PRESIGN_READ_TTL` | Presigned read URL lifetime |
| `BREVO_API_KEY` | Brevo API credential |
| `BREVO_SENDER_EMAIL` | Transactional email sender |
| `BREVO_SENDER_NAME` | Transactional email sender name |
| `EVENT_ID` | Event identifier used by the application |
| `ERP_PAYMENT_URL` | ERP payment integration URL |
| `FRONTEND_ORIGIN` | Primary frontend origin |
| `CORS_ORIGINS` | Permitted frontend origins |
| `SESSION_SECRET` | Session/token signing secret |
| `QR_SECRET` | QR credential signing secret |
| `EMAIL_WORKER_BATCH_SIZE` | Email worker batch size |
| `EMAIL_WORKER_INTERVAL_MS` | Email worker polling interval |
| `EMAIL_SEND_THROTTLE_MS` | Delay between email sends |

Refer to `.env.example` and the backend environment validation code for the complete, authoritative configuration and validation rules.

Never commit real credentials, tokens, private keys, or production environment files.

---

## Security

The application includes security mechanisms such as:

- Argon2id password hashing.
- Authentication middleware and role-based access control.
- Zod request validation.
- Rate limiting.
- Token and credential utilities.
- Controlled file upload and download using presigned URLs.
- Private object storage.
- Audit logging for operational actions.
- Database-backed attendance enforcement.

For production deployments:

- Serve the application over HTTPS.
- Keep secrets in the deployment environment, not in source control.
- Restrict database and object-storage permissions.
- Use short-lived presigned URLs.
- Protect staff accounts and credentials.
- Back up the database and verify restoration procedures.
- Review access permissions and audit logs regularly.

---

## Documentation

Local deployment, Railway production setup, security guidelines, test plan, failover runbook, and the SRS specification are documented alongside the codebase (`DEPLOYMENT_LOCAL.md`, `DEPLOYMENT_RAILWAY.md`, `SECURITY.md`, `TEST_PLAN.md`, `FAILOVER_RUNBOOK.md`).

---

## License

Copyright (c) 2026 Sudeep J Shivashettar. **All Rights Reserved.**  
This repository is proprietary and not open source. No permission is granted to copy, modify, distribute, or use any part of this code without explicit written authorization.

---

## Project

**Dandiya Night 2026**

Source code: https://github.com/ShettyBro/dandiya-reg
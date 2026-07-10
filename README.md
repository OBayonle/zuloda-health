# Zuloda Vitals Ingestion Service

A production-quality vitals ingestion platform for receiving wearable device webhooks, persisting health readings, and exposing a role-based API with a minimal clinician/patient dashboard.

## Architecture

```
Wearable Provider
       │  HMAC-signed webhook
       ▼
┌──────────────────────────────────────────────────┐
│  Express API (server/)                           │
│                                                  │
│  Route → Controller → Service → Repository       │
│              ↑                                   │
│         Middleware (auth, HMAC, RBAC, validate)  │
└──────────────────────┬───────────────────────────┘
                       │ Prisma ORM
                       ▼
              ┌─────────────────┐
              │   PostgreSQL    │
              └─────────────────┘
                       ▲
                       │ JWT-authenticated REST
┌──────────────────────┴───────────────────────────┐
│  Next.js Dashboard (client/)                     │
└──────────────────────────────────────────────────┘
```

### Layer responsibilities


| Layer            | Responsibility                                     |
| ---------------- | -------------------------------------------------- |
| **Controllers**  | HTTP request/response mapping only                 |
| **Services**     | Business logic, authorization rules, orchestration |
| **Repositories** | Data access via Prisma — no business logic         |
| **Validators**   | Zod schemas for input validation                   |
| **Middleware**   | Cross-cutting concerns (auth, HMAC, errors)        |
| **Constants**    | Shared enums and configuration values              |


## Tech stack

- **Backend:** Node.js, Express, TypeScript, Prisma, Zod, JWT
- **Frontend:** Next.js (App Router), React, TypeScript, TailwindCSS
- **Database:** PostgreSQL
- **Testing:** Vitest, Supertest
- **Infrastructure:** Docker Compose (local PostgreSQL)

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- npm 10+

## Running locally

```bash
# 1. Clone and install
cp .env.example .env
npm install

# 2. Start PostgreSQL
docker compose up -d

# 3. Run migrations and seed
npm run db:migrate --workspace=server
npm run db:seed --workspace=server

# 4. Start development servers
npm run dev
```

The API runs on `http://localhost:3001` and the dashboard on `http://localhost:3000`.

### Demo credentials


| Role      | Email                   | Password      |
| --------- | ----------------------- | ------------- |
| Clinician | `clinician@example.com` | `password123` |
| Patient   | `patient@example.com`   | `password123` |


## API endpoints


| Method | Path                         | Auth                    | Description                                    |
| ------ | ---------------------------- | ----------------------- | ---------------------------------------------- |
| `POST` | `/api/auth/login`            | —                       | Issue JWT                                      |
| `POST` | `/api/webhooks/readings`     | HMAC                    | Ingest wearable reading                        |
| `GET`  | `/api/readings`              | JWT (Patient/Clinician) | List own readings (patient) or all (clinician) |
| `GET`  | `/api/patients/:id/readings` | JWT (Clinician)         | Readings for a specific patient                |
| `GET`  | `/api/readings/stats`        | JWT                     | Latest vitals and today's step count           |
| `GET`  | `/health`                    | —                       | Health check                                   |


## Security decisions

- **HMAC-SHA256** webhook verification with `crypto.timingSafeEqual()` to prevent timing attacks
- **JWT** bearer tokens with role claims for API authentication
- **RBAC** enforced at the API layer — patients can only access their own data
- **bcrypt** password hashing (cost factor 12)
- **Zod** input validation at every boundary
- **Helmet** security headers, **CORS** restricted to known origins
- **Prisma** parameterized queries — no raw SQL string concatenation
- **Deterministic event hashing** (SHA-256) for webhook deduplication
- **Environment variables** validated at startup via Zod
- **Centralized error handling** — no stack traces leaked in production

## Tradeoffs


| Decision                              | Rationale                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------- |
| Monorepo with npm workspaces          | Simplest setup for a small team; avoids publishing overhead                              |
| Repository pattern over active record | Clear separation of data access from business logic                                      |
| JWT in Authorization header           | Stateless auth suitable for API + SPA; httpOnly cookies would be preferred in production |
| No message queue                      | Webhook volume is low; synchronous processing with dedup is sufficient for MVP           |
| No Redis                              | PostgreSQL unique constraint on `eventHash` handles deduplication                        |
| Minimal dashboard UI                  | Focus engineering effort on backend security and data integrity                          |


## Offline resilience (PWA)

The dashboard is read-heavy today, so resilience is mainly about not showing a blank screen when connectivity drops, not about queuing writes. In production I'd register a service worker (via next-pwa/Workbox) with a cache-first strategy for the app shell and static assets, so the UI itself loads instantly even offline. For data, I'd use a network-first-with-cache-fallback strategy on `/api/readings` and `/api/readings/stats`: successful responses get written to IndexedDB (or the Cache API) alongside a `lastSyncedAt` timestamp, and if the network call fails, the dashboard falls back to that cached payload and shows a visible "Offline — showing data as of [time]" banner rather than silently serving stale numbers as if they were live. I'd also add a web app manifest so the dashboard is installable.

If the dashboard later accepts writes from patients (e.g. self-reported symptoms), offline resilience gets harder — that would need a local mutation queue with retry-on-reconnect, and I'd reuse the same idempotency pattern already built for webhook ingestion (a deterministic event key) so a retried mutation can't be double-applied.

## Future improvements

- **Offline strategy (ingestion):** Queue webhook events in a durable store (SQS/Kafka) with at-least-once delivery and idempotent consumers
- **Rate limiting:** Per-device and per-IP throttling on webhook endpoint
- **Audit logging:** Immutable audit trail for all PHI access (who, what, when)
- **Encryption at rest:** Field-level encryption for sensitive vitals data
- **Refresh tokens:** Short-lived access tokens with rotating refresh tokens
- **OpenTelemetry:** Distributed tracing across webhook ingestion pipeline
- **Device registration:** Admin API to register/rotate device credentials
- **Alerting:** Threshold-based notifications for abnormal vitals

## Healthcare compliance considerations

This service handles Protected Health Information (PHI) and is designed with compliance principles in mind:

- **HIPAA principles:** Minimum necessary access, audit controls, integrity controls, transmission security
- **NDPA (Nigeria Data Protection Act):** Lawful processing, data minimization, purpose limitation, accountability
- **Least privilege:** RBAC ensures patients see only their data; clinicians see only what they need
- **Encryption:** TLS in transit; database encryption at rest recommended for production
- **Audit logging:** All PHI access should be logged with actor, resource, and timestamp (planned)
- **Data retention:** Configurable retention policies with secure deletion
- **BAA requirements:** Production deployment requires Business Associate Agreements with cloud providers

> **Note:** This is a take-home assessment demonstrating architectural awareness. A production healthcare deployment requires formal compliance review, penetration testing, and legal assessment.

## AI tools used

I used Cursor AI was as a development assistant for scaffolding, boilerplate generation, and documentation. All architectural decisions, security patterns, and business logic were reviewed and validated by me.

## Project structure

```
Zuloda/
├── README.md
├── docker-compose.yml
├── .env.example
├── package.json
├── client/                  # Next.js dashboard
└── server/                  # Express API
    ├── prisma/
    ├── src/
    │   ├── app.ts           # Express app factory
    │   ├── server.ts        # Entry point
    │   ├── config/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── routes/
    │   ├── services/
    │   ├── repositories/
    │   ├── validators/
    │   ├── constants/
    │   ├── utils/
    │   └── types/
    └── tests/
        ├── unit/
        └── integration/
```

## License

Private — Zuloda Health take-home assessment.
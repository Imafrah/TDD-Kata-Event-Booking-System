# TicketPulse — Event Ticket Booking System

A full-stack Event Ticket Booking System engineered with **Test-Driven Development (TDD)**, **SOLID architecture**, **TypeScript**, **Express 5**, **SQLite (`node:sqlite`)**, **React 19**, and **Tailwind CSS v4**.

| Aspect | Specification |
| --- | --- |
| **Backend** | Node.js (TypeScript), Express 5, `node:sqlite` (WAL mode), JWT, `crypto.scrypt` |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7 |
| **Testing** | Vitest, Supertest, React Testing Library, V8 Coverage (**46 / 46 tests passing**) |
| **Workflow** | Strict Red-Green-Refactor Git history with AI co-authorship transparency |

---

## Table of Contents

1. [Overview & Key Capabilities](#1-overview--key-capabilities)
2. [Architecture & Engineering Design](#2-architecture--engineering-design)
3. [Business Rules Matrix](#3-business-rules-matrix)
4. [API Reference](#4-api-reference)
5. [Project Structure](#5-project-structure)
6. [Local Setup & Configuration](#6-local-setup--configuration)
7. [Testing & Coverage Report](#7-testing--coverage-report)
8. [Screenshots](#8-screenshots)
9. [My AI Usage](#9-my-ai-usage)

---

## 1. Overview & Key Capabilities

TicketPulse manages end-to-end event discovery, real-time seat reservation, and administrative event operations.

### Member Capabilities
- **Authentication**: Register and sign in via JWT-authenticated endpoints.
- **Live Event Discovery**: Browse upcoming events ordered chronologically (past events excluded automatically).
- **Multi-Criteria Search & Filtering**: Live debounced (`220ms`) filtering by event name, venue, category, price range, and local-timezone-aware date ranges, with `AbortController` cancellation for superseded requests.
- **Atomic Ticket Booking**: Interactive ticket quantity selector with live total calculation and disabled controls for sold-out or already-started events.
- **Booking Management**: View personal booking history with price-at-booking snapshots and cancel eligible confirmed reservations before event start.

### Administrator Capabilities
- **Event Lifecycle Management**: Create, update, and delete events with case-insensitive unique event code enforcement.
- **Seat Inventory Replenishment**: Add seat allocations (`POST /api/events/:id/add-seats`) atomically.

---

## 2. Architecture & Engineering Design

### Layered Backend (SOLID)

```mermaid
flowchart LR
  Client["React SPA (Vite + Tailwind)"] -->|"REST + Bearer JWT"| Routes["Express Routes & Auth Middleware"]
  Routes --> Services["Service Layer (Auth, Event, Booking)"]
  Services -->|"Interfaces (DIP)"| Repos["SQLite Repositories (StatementSync)"]
  Repos -->|"WAL + BEGIN IMMEDIATE"| DB[("On-Disk SQLite (.db)")]
```

- **Domain (`backend/src/domain`)**: Core entities, DTOs, and typed `AppError` subclasses (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
- **Repositories (`backend/src/repositories`)**: Interface-driven (`IUserRepository`, `IEventRepository`, `IBookingRepository`) data access using pre-compiled `StatementSync` prepared statements and `UPDATE ... RETURNING *`.
- **Services (`backend/src/services`)**: Isolated business validation and orchestration (`AuthService`, `EventService`, `BookingService`) testable with in-memory repository doubles.
- **Transport (`backend/src/routes`, `backend/src/middleware`)**: Thin Express routers protected by JWT verification and `requireAdmin` RBAC guards, plus centralized error serialization.

### High-Concurrency & System Design Guarantees

- **Idempotency Keys (`Idempotency-Key` Middleware)**: `POST /api/events/:id/book` and `POST /api/bookings/:id/cancel` persist `(user_id, method, path, idempotency_key, request_hash)` in SQLite. Retries with the same key and payload replay the cached `201`/`200` response (`X-Idempotent-Replay: true`) without deducting seats twice; reusing a key with a mismatched payload returns `409 Conflict`.
- **Rate Limiting (`429 Too Many Requests`)**: Fixed-window rate limiters protect `/api/auth` (`AUTH_RATE_LIMIT_MAX`, default `60/min`) and `/api` (`API_RATE_LIMIT_MAX`, default `1000/min`), emitting standard `X-RateLimit-*` and `Retry-After` headers.
- **Observability & Readiness Probes**: Every request receives an `X-Request-Id` correlation header. `GET /api/health` executes a live SQLite readiness probe (`SELECT 1`), and admin-only `GET /api/metrics` exposes request counts, status distributions, average latency, and cache hit/miss stats.
- **SQLite WAL Concurrency Tuning (`backend/src/db/database.ts`)**: Configured with `journal_mode = WAL`, `busy_timeout = 5000`, `synchronous = NORMAL`, `cache_size = -64000` (64 MB), `temp_store = MEMORY`, `mmap_size = 268435456` (256 MB), and composite indexes on `(category, date_time)`, `(ticket_price)`, and `(user_id, booked_at DESC)`.
- **Atomic Seat Transactions**: Booking (`createBookingAtomic`) and cancellation (`cancelBookingAtomic`) run inside `BEGIN IMMEDIATE` transactions to prevent overselling or double refunds under concurrent load.
- **Bounded Read Cache**: `EventService` caches upcoming/search reads (`2000ms` TTL, max 200 entries) and invalidates immediately on every event or booking mutation.
- **Non-Blocking Auth & Transport**: Uses libuv worker-thread `crypto.scrypt` (`timingSafeEqual`, with `bcryptjs` fallback compatibility), `compression()` gzip responses, tuned HTTP Keep-Alive timeouts (`keepAliveTimeout = 65000`), and an optional multi-core cluster entrypoint (`npm run start:cluster`).

### Frontend Design System

- Styled with a tactile sticker-book aesthetic (`#013900` deep forest canvas, `#fff8e7` / `#fff1a2` cream cards, `#b6fe00` acid lime CTAs, `#ff7e00` safety orange highlights, `#fcd805` sticker tags) pairing **Kalmansk** (rounded condensed industrial display font, with `Barlow Condensed` fallback), **Inter Tight**, **Nothing You Could Do**, and **JetBrains Mono** (`tabular-nums`) with Indian Rupee (`₹`) currency formatting.

---

## 3. Business Rules Matrix

| Rule | Enforcement | Error Status |
| --- | --- | --- |
| **Unique Event Code** | Case-insensitive uniqueness enforced on create and update | `409 Conflict` |
| **Ticket Count** | Must be a whole integer `>= 1` and `<= seatsAvailable`; rejected requests leave seats unchanged | `400 Bad Request` |
| **No Past Events** | Events with `dateTime <= now` cannot be booked | `400 Bad Request` |
| **Booking Snapshot** | Stores `userId`, `eventId`, `tickets`, `totalPrice` (`ticketPrice * tickets` at booking time), `bookedAt`, and `status` | `201 Created` |
| **Owner-Only Cancel** | Only the booking creator may cancel; non-owners are rejected | `403 Forbidden` |
| **Pre-Event Cancel** | Bookings cannot be cancelled once the event has started | `400 Bad Request` |
| **Idempotent Cancel** | Cancelling marks status `cancelled`, restores seats atomically, and rejects repeat cancellations | `409 Conflict` |

---

## 4. API Reference

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a member account and issue a JWT (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and issue a JWT (`200`) |

### Events (JWT Protected)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Authenticated | List all upcoming events sorted chronologically |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (`201`) |
| `PUT` | `/api/events/:id` | Admin | Update event details (`200`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event (`200`) |

### Health & Observability

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Live SQLite readiness probe (`200 ok` / `503 degraded`) |
| `GET` | `/api/metrics` | Admin | Request throughput, status counts, average latency, and cache hit/miss stats |

### Bookings (JWT Protected)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Book `{ "tickets": number }` for an upcoming event (`201`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": number }` to an event (`200`) |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve the logged-in user's bookings with event metadata |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before event start and restore seats |

---

## 5. Project Structure

```text
TDD-Kata-Event-booking-System/
├── .gitignore
├── README.md
├── docs/
│   ├── screenshots/
│   │   ├── auth.png                          # Authentication screen
│   │   ├── events.png                        # Upcoming events & live filter dashboard
│   │   ├── booking-modal.png                 # Ticket booking quantity modal
│   │   ├── my-bookings.png                   # User bookings & cancellation passes
│   │   └── admin.png                         # Admin event & seat management console
│   └── test-report.md                        # Test execution & V8 coverage report
├── prompts/
│   └── antigravity-transcript.jsonl          # Unedited raw AI session history
├── backend/
│   ├── .env.example                          # Sample environment variables
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   ├── src/
│   │   ├── app.ts                            # Express app factory with DI
│   │   ├── server.ts                         # Single-process HTTP server (Keep-Alive tuned)
│   │   ├── cluster.ts                        # Multi-core cluster entrypoint
│   │   ├── config/
│   │   │   └── env.ts                        # Environment loader
│   │   ├── db/
│   │   │   ├── database.ts                   # SQLite WAL setup, indexes & transactions
│   │   │   └── seed.ts                       # Idempotent demo users & sample events
│   │   ├── domain/
│   │   │   ├── errors.ts                     # Typed AppError hierarchy (400/401/403/404/409)
│   │   │   └── types.ts                      # Core entities & DTO interfaces
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts             # JWT verification & admin guard
│   │   │   ├── errorHandler.ts               # Centralized HTTP error serializer
│   │   │   ├── idempotencyMiddleware.ts      # Idempotency-Key deduplication & replay
│   │   │   ├── observability.ts              # X-Request-Id & latency/status metrics
│   │   │   └── rateLimiter.ts                # Windowed rate limiting (429 Retry-After)
│   │   ├── repositories/
│   │   │   ├── interfaces.ts                 # IUserRepository, IEventRepository, IBookingRepository
│   │   │   ├── sqliteUserRepository.ts       # Prepared-statement user queries
│   │   │   ├── sqliteEventRepository.ts      # Event CRUD, search & atomic seat adjustment
│   │   │   └── sqliteBookingRepository.ts    # Atomic booking & cancellation transactions
│   │   ├── routes/
│   │   │   ├── authRoutes.ts                 # /api/auth/* endpoints
│   │   │   ├── eventRoutes.ts                # /api/events/* endpoints
│   │   │   └── bookingRoutes.ts              # /api/bookings/* endpoints
│   │   └── services/
│   │       ├── authService.ts                # scrypt hashing, login & JWT service
│   │       ├── eventService.ts               # Validation, search & bounded read cache
│   │       └── bookingService.ts             # Booking, add-seats & cancellation logic
│   └── tests/
│       ├── helpers/
│       │   └── testContext.ts                # Per-suite temporary on-disk SQLite harness
│       ├── unit/
│       │   ├── authService.test.ts
│       │   ├── eventService.test.ts
│       │   └── bookingService.test.ts
│       └── integration/
│           ├── auth.test.ts
│           ├── events.test.ts
│           ├── bookings.test.ts
│           ├── concurrency.test.ts           # 50-race booking & 200-read burst tests
│           └── systemDesign.test.ts          # Idempotency, rate limit & observability tests
└── frontend/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx                           # Router & protected route shell
        ├── main.tsx                          # React DOM entrypoint
        ├── index.css                         # Tailwind v4 theme & typography tokens
        ├── vite-env.d.ts
        ├── api/
        │   └── client.ts                     # Typed fetch client with AbortSignal support
        ├── context/
        │   └── AuthContext.tsx               # JWT session state & persistence
        ├── types/
        │   └── api.ts                        # Frontend API response & filter types
        ├── utils/
        │   └── format.ts                     # Currency, date/time & category formatters
        ├── test/
        │   └── setup.ts                      # Vitest + Jest DOM setup
        ├── components/
        │   ├── Navbar.tsx                    # Top navigation bar
        │   ├── EventCard.tsx                 # Perforated event card with seat indicators
        │   ├── BookModal.tsx                 # Ticket quantity & total price modal
        │   └── __tests__/
        │       ├── EventCard.test.tsx
        │       └── BookModal.test.tsx
        └── pages/
            ├── AuthPage.tsx                  # Sign In / Create Account & demo quick-fill
            ├── EventsPage.tsx                # Upcoming events & live debounced search
            ├── MyBookingsPage.tsx            # User bookings & cancellation actions
            ├── AdminPage.tsx                 # Admin event CRUD & seat management
            └── __tests__/
                └── EventsPage.test.tsx
```

---

## 6. Local Setup & Configuration

### Prerequisites
- **Node.js** `v22.5+` (verified on `v26.13.1` with built-in `node:sqlite`)
- **npm** `v10+`

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Optional: customize configuration
npm run dev
```

On startup, the backend initializes `backend/data/event-booking.db` and idempotently seeds sample upcoming events plus demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| **Demo Member** | `alex@ticketpulse.com` | `User@123` |
| **Demo Admin** | `admin@ticketpulse.com` | `Admin@123` |

#### Environment Variables (`backend/.env.example`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP server port |
| `JWT_SECRET` | Dev fallback | Secret key used to sign/verify JWT tokens |
| `JWT_EXPIRES_IN` | `24h` | JWT expiration window |
| `DB_PATH` | `./data/event-booking.db` | On-disk SQLite database file path |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `SEED_ADMIN_EMAIL` | `admin@ticketpulse.com` | Initial seeded administrator email |
| `SEED_ADMIN_PASSWORD` | `Admin@123` | Initial seeded administrator password |

#### Production & Multi-Core Execution

```bash
cd backend
npm run build
npm start              # Single-process production server
npm run start:cluster  # Multi-core cluster across available CPU cores
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://localhost:4000`).

---

## 7. Testing & Coverage Report

### Backend Suite (`npm test` / `npm run test:coverage`)

```bash
cd backend
npm test
npm run test:coverage
```

- **Result**: **8 test files passed, 40 / 40 tests passed** (`88.01%` statement/line coverage, `93.97%` function coverage).
- **Concurrency Verification**: `tests/integration/concurrency.test.ts` validates 50 simultaneous booking requests racing for 10 seats (`10` succeed, `40` rejected cleanly, `0` oversells in `309ms`), 200 concurrent event/search reads (`356ms`), and 20 concurrent `scrypt` registrations (`401ms`).

### Frontend Suite (`npm test`)

```bash
cd frontend
npm test
```

- **Result**: **3 test files passed, 6 / 6 tests passed** (covering `EventCard` disabled states, `BookModal` live total calculations, and `EventsPage` live search/filtering and local-day ISO date bounds).

See [docs/test-report.md](docs/test-report.md) for the complete module-by-module coverage breakdown.

---

## 8. Screenshots

### Authentication (Sign In & Create Account)
![Authentication](docs/screenshots/auth.png)

### Upcoming Events & Live Search Filter
![Upcoming Events Dashboard](docs/screenshots/events.png)

### Ticket Booking Modal
![Booking Modal](docs/screenshots/booking-modal.png)

### My Bookings & Cancellation
![My Bookings](docs/screenshots/my-bookings.png)

### Admin Console
![Admin Console](docs/screenshots/admin.png)

---

## 9. My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an AI engineering pair throughout design, TDD implementation, performance tuning, and UI refinement.

### How AI Was Used
- **Architecture & Domain Modeling**: Collaborated on the SOLID separation across repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`), typed error handling, and SQLite `BEGIN IMMEDIATE` transaction boundaries.
- **TDD (Red-Green-Refactor)**: Generated unit tests (using in-memory repository doubles) and Supertest integration tests (against per-suite temporary SQLite files on disk) before implementing production modules, verifying failing Red runs prior to each Green commit.
- **Frontend & Search UX**: Built the React + TypeScript + Tailwind CSS SPA, resolved local-timezone date-range boundary mismatches, added `AbortController` request cancellation for live search, and iterated on visual craft.
- **Concurrency & Throughput**: Implemented SQLite WAL/mmap pragmas, prepared statement caching, bounded read caching with write invalidation, non-blocking `crypto.scrypt`, gzip compression, multi-core clustering, and concurrent load tests.

### Reflection on AI Impact
AI dramatically compressed boilerplate and test-authoring time across SQLite data mapping, edge-case coverage (fractional tickets, past-event rejections, double-cancellation prevention, price snapshots, and concurrent seat races), and frontend styling iterations. Pairing AI velocity with disciplined Red-Green-Refactor commits and explicit post-edit test verification kept code quality high and every requirement traceable.

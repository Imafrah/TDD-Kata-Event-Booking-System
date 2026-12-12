# TicketPulse — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, **SOLID principles**, **TypeScript**, **Express**, **SQLite**, **React**, and **Tailwind CSS**.

---

## Project Overview

TicketPulse is a box-office event directory and seat-reservation platform. Members can browse upcoming live events, search and filter in real time across multiple criteria, book tickets with atomic seat inventory protection, and review or cancel eligible bookings. Administrators have a dedicated console to create, edit, delete, and replenish seats for events.

### Architecture & Design Highlights

- **Layered Backend Architecture (SOLID)**:
  - **Domain (`backend/src/domain`)**: Core types and typed `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
  - **Repositories (`backend/src/repositories`)**: Interface-driven (`IUserRepository`, `IEventRepository`, `IBookingRepository`) SQLite implementations using Node's built-in `node:sqlite` (`DatabaseSync`) with pre-compiled `StatementSync` prepared statements and `UPDATE ... RETURNING *`.
  - **Services (`backend/src/services`)**: Business rule validation (`AuthService`, `EventService`, `BookingService`) decoupled from HTTP transport and storage details.
  - **Routes & Middleware (`backend/src/routes`, `backend/src/middleware`)**: Express routers protected by JWT authentication and `requireAdmin` role guards.
- **High-Concurrency & Performance**:
  - **SQLite WAL Tuning**: Configured with `WAL` journal mode, `busy_timeout = 5000`, `synchronous = NORMAL`, `64 MB` page cache, `MEMORY` temp store, `256 MB` memory-mapped I/O, and composite search/booking indexes.
  - **Atomic Transactions**: Ticket reservations (`POST /api/events/:id/book`) and cancellations (`POST /api/bookings/:id/cancel`) run inside `BEGIN IMMEDIATE` transactions so concurrent requests never oversell seats or double-refund bookings.
  - **Read Cache with Instant Invalidation**: `EventService` caches upcoming/search queries (2s TTL, bounded to 200 entries) and invalidates immediately on any event or booking mutation.
  - **Non-Blocking Auth & Transport**: Uses libuv worker-thread `crypto.scrypt` (`timingSafeEqual`, with `bcryptjs` fallback compatibility), `compression()` gzip responses, tuned HTTP Keep-Alive sockets, and an optional `node:cluster` multi-core entrypoint (`npm run start:cluster`).
- **On-Disk Persistence**: Uses a real SQLite file (`backend/data/event-booking.db`) in runtime and isolated temporary SQLite files on disk during integration tests.

### Business Rules Enforced

- **Unique Event Code**: Case-insensitive uniqueness across create and update (`409 Conflict`).
- **Ticket Count Validation**: Whole integer `>= 1` and `<= seatsAvailable`; invalid counts return `400 Bad Request` without modifying seat inventory.
- **No Past-Event Bookings**: Events whose `dateTime` has already passed cannot be booked (`400 Bad Request`).
- **Price Snapshot**: Each booking stores `totalPrice = ticketPrice * tickets` at the moment of booking, preserved even if an admin updates the event price later.
- **Cancellation Rules**: Only the booking owner (`403 Forbidden` otherwise) can cancel before the event starts; restores seats atomically and rejects duplicate cancellations (`409 Conflict`).

### Frontend Highlights

- **Editorial Sticker-Book UI**: Built with React 19, TypeScript, and Tailwind CSS v4 inspired by `sweet-tape.com` — pairing deep forest green (`#013900`), acid lime (`#b6fe00`), safety orange (`#ff7e00`), sticker yellow (`#fcd805`), and warm cream (`#fff8e7`) surfaces with `Barlow Condensed` display headlines, `Inter Tight` UI copy, `Nothing You Could Do` handwritten notes, and `IBM Plex Mono` (`tabular-nums`) figures.
- **Live Search & Filtering**: Supports instant/debounced (`220ms`) filtering by event name, venue, category, price range, and timezone-aware local date range, plus `AbortController` cancellation for superseded in-flight requests.
- **Role-Based Views**: Authentication (Sign In / Register + Demo User & Demo Admin quick-fill), Upcoming Events Dashboard, Booking Modal, My Bookings, and Admin Console.

---

## Project Structure

```text
TDD-Kata-Event-booking-System/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loader
│   │   ├── db/              # AppDatabase (SQLite WAL + schema) & seed script
│   │   ├── domain/          # Types and typed AppError hierarchy
│   │   ├── middleware/      # JWT auth, admin guard, centralized error handler
│   │   ├── repositories/    # Interfaces & prepared-statement SQLite repositories
│   │   ├── routes/          # Express routers (/auth, /events, /bookings)
│   │   ├── services/        # AuthService, EventService (cached), BookingService
│   │   ├── app.ts           # Express app factory with DI
│   │   ├── server.ts        # Single-process HTTP server with Keep-Alive tuning
│   │   └── cluster.ts       # Multi-core cluster bootstrap
│   └── tests/
│       ├── unit/            # Service unit tests
│       └── integration/     # Supertest + SQLite tests (auth, events, bookings, concurrency)
├── frontend/
│   └── src/
│       ├── api/             # Typed fetch client with AbortSignal support
│       ├── components/      # Navbar, EventCard, BookModal (+ component tests)
│       ├── context/         # AuthContext (JWT + user session persistence)
│       ├── pages/           # AuthPage, EventsPage, MyBookingsPage, AdminPage (+ page tests)
│       └── utils/           # Currency, date/time, and category formatters
└── docs/
    └── test-report.md       # Full test and V8 coverage report
```

---

## Tech Stack

- **Backend**: Node.js (v22.5+/v26 with `node:sqlite`), TypeScript, Express 5, `compression`, `jsonwebtoken`, `node:crypto` (`scrypt`) / `bcryptjs`, Helmet, CORS
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons
- **Testing**: Vitest, Supertest, V8 Coverage, React Testing Library, JSDOM

---

## API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new user account (`201`)
- `POST /api/auth/login` — Authenticate and receive a JWT (`200`)

### Events (JWT Protected)
- `GET /api/events` — List all upcoming events ordered chronologically
- `GET /api/events/search` — Search upcoming events by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create a new event (**Admin only**, unique `eventCode`)
- `PUT /api/events/:id` — Update event details (**Admin only**, unique `eventCode`)
- `DELETE /api/events/:id` — Delete an event (**Admin only**)

### Bookings (JWT Protected)
- `POST /api/events/:id/book` — Book `{ "tickets": number }` for an upcoming event
- `POST /api/events/:id/add-seats` — Add `{ "seats": number }` to an event (**Admin only**)
- `GET /api/bookings/me` — List the authenticated user's bookings
- `POST /api/bookings/:id/cancel` — Cancel an eligible confirmed booking before event start and restore seats

---

## Local Setup & Running Instructions

### Prerequisites
- Node.js **v22.5+** (tested on **v26.13.1** with built-in `node:sqlite`)
- npm **v10+**

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Optional: customize PORT, JWT_SECRET, DB_PATH, etc.
npm run dev
```

The backend API starts on `http://localhost:4000` and automatically initializes the SQLite schema plus idempotent demo accounts and sample upcoming events:

- **Demo User**: `alex@ticketpulse.com` / `User@123`
- **Demo Admin**: `admin@ticketpulse.com` / `Admin@123`

To build and run in production mode:
```bash
npm run build
npm start              # Single-process HTTP server
npm run start:cluster  # Multi-core cluster across all CPU cores
```

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend SPA starts on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000`.

---

## Running Tests & Test Report

### Backend Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```
**Observed results**: **7 test files passed, 37 tests passed** (`87.01%` statement/line coverage, `93.42%` function coverage), including concurrent booking race tests (50 simultaneous requests for 10 seats with 0 oversells) and 200-request parallel read bursts.

### Frontend Tests
```bash
cd frontend
npm test
```
**Observed results**: **3 test files passed, 6 tests passed**.

Full test details and coverage metrics are available in [docs/test-report.md](docs/test-report.md).

---

## Screenshots

Run both servers locally (`http://localhost:5173`) to preview and capture screenshots of the live SPA in `docs/screenshots/`:
1. **Authentication Page** — Sign In / Create Account with Demo Member & Demo Admin quick-fill controls.
2. **Upcoming Events Dashboard** — Event cards with perforated ticket stubs, live multi-criteria search/filter bar, seat counts, and disabled states for sold-out or started events.
3. **Booking Modal** — Interactive ticket quantity selector with live total price calculation.
4. **My Bookings Page** — Confirmed/cancelled booking stubs with price-at-booking snapshot and Cancel action.
5. **Admin Console** — Create/update/delete events and replenish seat inventory.

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an AI pair-programming and engineering assistant throughout the assessment.

### How I Used AI
- **Architecture & Domain Modeling**: Designed the SOLID separation between repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`), service-layer business rules, and Express route handlers, using SQLite `BEGIN IMMEDIATE` transactions for atomic seat booking and cancellation.
- **TDD Workflow (Red-Green-Refactor)**: Wrote failing unit tests (in-memory repository doubles) and Supertest integration tests (against temporary on-disk SQLite databases) first, verified Red test output, and then implemented production code to turn each module Green before committing.
- **UI Redesign & Search Fix**: Diagnosed the search/filter UX and local timezone date-range edge case, added `AbortController` request cancellation and live debounced filtering, and applied the `unslop` design methodology to refine typography, spacing, warm paper-ink contrast, and ticket-stub card craft.
- **Concurrency & Throughput Tuning**: Added SQLite WAL pragmas, prepared statement caching, bounded read caching with write invalidation, non-blocking `crypto.scrypt` hashing, gzip compression, multi-core cluster support, and concurrency/burst integration tests.

### Reflection on AI Impact
Using AI significantly accelerated boilerplate setup, edge-case test generation (fractional tickets, past-event rejections, double-cancellation prevention, price-snapshot retention, and concurrent booking races), and iterative UI refinement. Maintaining strict Red-Green-Refactor Git commits and verifying every build, unit test, and integration test after each change ensured the final system remained clean, predictable, and verifiable.
#   T D D - K a t a - E v e n t - B o o k i n g - S y e t e m  
 
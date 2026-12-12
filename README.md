# TicketPulse — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, **SOLID principles**, **TypeScript**, **Express**, **SQLite**, **React**, and **Tailwind CSS**.

---

## Project Overview

TicketPulse allows users to browse upcoming live events, search and filter by multiple criteria, book tickets with atomic seat inventory protection, and manage or cancel eligible bookings. Administrators have dedicated controls to create, update, delete, and replenish seats for events.

### Architecture & Design Highlights

- **Layered Backend Architecture (SOLID)**:
  - **Domain (`backend/src/domain`)**: Core types and typed `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
  - **Repositories (`backend/src/repositories`)**: Interface-driven (`IUserRepository`, `IEventRepository`, `IBookingRepository`) SQLite implementations using Node's built-in `node:sqlite` (`DatabaseSync`) with foreign keys and WAL mode enabled.
  - **Services (`backend/src/services`)**: Pure business rule validation (`AuthService`, `EventService`, `BookingService`) decoupled from HTTP transport and storage details.
  - **Routes & Middleware (`backend/src/routes`, `backend/src/middleware`)**: Thin Express routers protected by JWT authentication and `requireAdmin` role guards.
- **Atomic SQLite Transactions**: Ticket reservations (`POST /api/events/:id/book`) and cancellations (`POST /api/bookings/:id/cancel`) execute inside `BEGIN IMMEDIATE` SQLite transactions so seats cannot be oversold or double-refunded.
- **On-Disk Database Persistence**: Uses a real SQLite database file (`backend/data/event-booking.db`) in runtime and isolated temporary SQLite files on disk during integration tests.

---

## Tech Stack

- **Backend**: Node.js (v22+/v26 with `node:sqlite`), TypeScript, Express 5, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons
- **Testing**: Vitest, Supertest, V8 Coverage, React Testing Library, JSDOM

---

## API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new user account (`201`)
- `POST /api/auth/login` — Authenticate and receive a JWT (`200`)

### Events (JWT Protected)
- `GET /api/events` — List all upcoming events ordered chronologically
- `GET /api/events/search` — Search upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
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
npm start          # Single-process HTTP server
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
**Observed results**: **7 test files passed, 37 tests passed** (`87.01%` statement/line coverage, `93.42%` function coverage), including concurrency and high-throughput burst tests.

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
1. **Authentication Page** — Sign In / Create Account with quick Demo User & Demo Admin fill buttons.
2. **Upcoming Events Dashboard** — Event grid with multi-criteria search/filter bar, seat indicators, and disabled states for sold-out or started events.
3. **Booking Modal** — Interactive ticket quantity selector with live total price calculation.
4. **My Bookings Page** — Confirmed/cancelled booking cards with price-at-booking snapshot and Cancel action.
5. **Admin Console** — Create/update/delete events and replenish seat inventory.

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an AI pair-programming and engineering assistant throughout the assessment.

### How I Used AI
- **Architecture & Domain Modeling**: Brainstormed the SOLID separation between repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`), service-layer business rules, and Express route handlers, as well as leveraging SQLite `BEGIN IMMEDIATE` transactions for concurrency-safe seat booking and cancellation.
- **TDD Workflow (Red-Green-Refactor)**: Generated unit tests (using in-memory repository doubles) and Supertest integration tests (against temporary on-disk SQLite databases) first, verified failing test runs, and then implemented the production code to turn each suite green before committing.
- **Frontend Implementation**: Scaffolded the React + TypeScript + Tailwind CSS v4 SPA components (`AuthPage`, `EventsPage`, `BookModal`, `MyBookingsPage`, `AdminPage`) and React Testing Library component tests.
- **Debugging & Verification**: Resolved TypeScript build configuration adjustments (`CommonJS` direct-execution checks in `seed.ts`, `vite/client` env typing) and aligned test assertions with domain error responses.

### Reflection on AI Impact
Using AI significantly accelerated boilerplate creation across repository SQL mappings, React Tailwind UI styling, and comprehensive edge-case test coverage (such as testing fractional tickets, past-event cancellation blocks, double-cancellation prevention, and price-snapshot retention). Staying disciplined with Red-Green-Refactor commits and reviewing every business rule carefully ensured that AI speed translated into verifiable, clean, and maintainable code.

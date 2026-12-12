# Test Report

## Summary

| Suite | Framework | Test Files | Tests Passed | Status |
| --- | --- | --- | --- | --- |
| Backend (Unit & Integration) | Vitest + Supertest + SQLite | 7 | 37 / 37 | Passed |
| Frontend (Component & Page Tests) | Vitest + React Testing Library | 3 | 6 / 6 | Passed |
| **Total** | | **10** | **43 / 43** | **Passed** |

---

## Backend Test Execution & Coverage (`npm run test:coverage`)

```text
 ✓ tests/unit/eventService.test.ts (6 tests) 9ms
 ✓ tests/unit/bookingService.test.ts (5 tests) 11ms
 ✓ tests/unit/authService.test.ts (5 tests) 271ms
 ✓ tests/integration/auth.test.ts (6 tests) 420ms
 ✓ tests/integration/events.test.ts (5 tests) 831ms
 ✓ tests/integration/concurrency.test.ts (3 tests) 1067ms
 ✓ tests/integration/bookings.test.ts (7 tests) 1480ms

 Test Files  7 passed (7)
      Tests  37 passed (37)
```

### V8 Coverage Summary

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **87.01** | **79.93** | **93.42** | **87.01** |
| `src/app.ts` | 97.56 | 100 | 100 | 97.56 |
| `src/config/env.ts` | 100 | 100 | 100 | 100 |
| `src/db/database.ts` | 90.47 | 75.00 | 100 | 90.47 |
| `src/domain/errors.ts` | 100 | 100 | 100 | 100 |
| `src/middleware/` | 77.77 | 68.75 | 100 | 77.77 |
| `src/repositories/` | 92.51 | 84.48 | 86.36 | 92.51 |
| `src/routes/` | 88.23 | 73.68 | 100 | 88.23 |
| `src/services/` | 88.66 | 81.20 | 96.87 | 88.66 |

---

## Frontend Test Execution (`npm test`)

```text
 ✓ src/components/__tests__/EventCard.test.tsx (3 tests) 85ms
 ✓ src/components/__tests__/BookModal.test.tsx (1 test) 93ms
 ✓ src/pages/__tests__/EventsPage.test.tsx (2 tests) 999ms

 Test Files  3 passed (3)
      Tests  6 passed (6)
```

---

## Key Scenarios Covered

- **Authentication & Authorization**: User registration, password hashing, duplicate email rejection (`409`), login verification (`200` / `401`), JWT middleware rejection on missing/invalid tokens (`401`), and admin-only RBAC guards (`403`).
- **Event Catalog & Search**: Chronological upcoming events filtering (excluding past events), case-insensitive unique `eventCode` enforcement on create and update (`409`), multi-criteria search (`name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`), and admin update/delete flows.
- **Bookings & Seat Inventory**: Atomic SQLite transaction booking & seat deduction, `totalPrice` snapshot preserved at booking time even after price updates, rejection of invalid ticket counts (`0`, negative, decimal, > available) without altering seats, rejection of past-event bookings, admin `add-seats`, user-scoped `GET /api/bookings/me`, owner-only cancellation returning seats, rejection of double cancellation (`409`), and rejection of cancellation after event start (`400`).
- **Frontend Components**: `EventCard` disabled states for sold-out and already-started events, `BookModal` live total price calculation and booking submission.

# Test Report

## Summary

| Suite | Framework | Test Files | Tests Passed | Status |
| --- | --- | --- | --- | --- |
| Backend (Unit & Integration) | Vitest + Supertest + SQLite | 8 | 40 / 40 | Passed |
| Frontend (Component & Page Tests) | Vitest + React Testing Library | 3 | 6 / 6 | Passed |
| **Total** | | **11** | **46 / 46** | **Passed** |

---

## Backend Test Execution & Coverage (`npm run test:coverage`)

```text
 ✓ tests/unit/bookingService.test.ts (5 tests) 13ms
 ✓ tests/unit/eventService.test.ts (6 tests) 14ms
 ✓ tests/unit/authService.test.ts (5 tests) 422ms
 ✓ tests/integration/systemDesign.test.ts (3 tests) 651ms
 ✓ tests/integration/auth.test.ts (6 tests) 672ms
 ✓ tests/integration/events.test.ts (5 tests) 1287ms
 ✓ tests/integration/concurrency.test.ts (3 tests) 1604ms
 ✓ tests/integration/bookings.test.ts (7 tests) 2212ms

 Test Files  8 passed (8)
      Tests  40 passed (40)
```

### V8 Coverage Summary

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **88.01** | **79.23** | **93.97** | **88.01** |
| `src/app.ts` | 100 | 57.14 | 100 | 100 |
| `src/config/env.ts` | 100 | 100 | 100 | 100 |
| `src/db/database.ts` | 88.00 | 70.00 | 100 | 88.00 |
| `src/domain/errors.ts` | 100 | 100 | 100 | 100 |
| `src/middleware/` | 88.02 | 76.47 | 100 | 88.02 |
| `src/repositories/` | 92.51 | 84.48 | 86.36 | 92.51 |
| `src/routes/` | 88.81 | 73.68 | 100 | 88.81 |
| `src/services/` | 88.80 | 81.33 | 96.87 | 88.80 |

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

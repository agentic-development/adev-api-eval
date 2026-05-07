# Live Spec: Pagination for Book Listing

<!-- Live Spec within the bookstore charter.
     This defines a specific behavioral contract that drives implementation and testing.
     Parent Charter: .context-index/specs/features/bookstore/charter.md -->

---
charter: bookstore
status: review-pending
risk_level: low
milestone: v2
revision: 3
charter-revision: 1
created: 2026-05-06
updated: 2026-05-06
---

## Behavioral Contract

Add pagination support to the `GET /api/books` endpoint using `limit` and `offset` query parameters. When pagination parameters are provided, the response wraps results in a `{ data, total }` envelope. When no pagination parameters are provided, the endpoint returns a plain array for backward compatibility.

### Preconditions

- The bookstore API is running with seed data loaded
- Books table contains at least 12 records
- The `GET /api/books` endpoint exists and returns all books as an array

### Behaviors

1. **When** `GET /api/books` is called without pagination params **then** it returns all books as a plain JSON array (backward compatible).

2. **When** `GET /api/books?limit=5` is called **then** it returns at most 5 books in `{ "data": [...], "total": <count> }` format.

3. **When** `GET /api/books?limit=5&offset=5` is called **then** it returns books starting from position 6, skipping the first 5, in `{ "data": [...], "total": <count> }` format.

4. **When** `GET /api/books?offset=5` is called without limit **then** it returns all books starting from position 6 in `{ "data": [...], "total": <count> }` format.

5. **When** `GET /api/books?limit=5&offset=100` is called and offset exceeds the number of books **then** it returns `{ "data": [], "total": <count> }` with an empty data array.

6. **When** `GET /api/books?limit=5` is called **then** the `total` field in the response contains the total count of all books in the database, not just the returned page.

7. **When** `GET /api/books?limit=-1` or `GET /api/books?limit=0` is called **then** it returns 400 with `{ "error": "limit must be a positive integer" }`.

8. **When** `GET /api/books?offset=-1` is called **then** it returns 400 with `{ "error": "offset must be a non-negative integer" }`.

### Postconditions

- Existing tests continue to pass (no breaking changes to the default behavior)
- Pagination metadata (`total`) allows clients to compute total pages
- Results are ordered consistently by `b.id` regardless of pagination

### Error Cases

| Condition | Expected Behavior | HTTP Status |
|-----------|-------------------|-------------|
| `limit` is negative or zero | `{ "error": "limit must be a positive integer" }` | 400 |
| `offset` is negative | `{ "error": "offset must be a non-negative integer" }` | 400 |
| `limit` is not a number (e.g., "abc") | `{ "error": "limit must be a positive integer" }` | 400 |
| `offset` is not a number (e.g., "abc") | `{ "error": "offset must be a non-negative integer" }` | 400 |
| `limit` is a float (e.g., 2.5) | `{ "error": "limit must be a positive integer" }` | 400 |

## System Constitution Reference

- **Principle:** "Database abstraction — All SQL queries go through the `db.query()` helper" — Applies because pagination adds new parameterized queries for COUNT and LIMIT/OFFSET that must use `db.query()`.
- **Principle:** "Error responses: Always `{ "error": "<message>" }` with appropriate HTTP status" — Applies because validation errors for limit/offset must follow the standard error envelope.
- **Principle:** "Centralized error handling — All route errors flow through the error handler middleware" — Applies because unexpected errors during pagination queries must propagate to the error handler via `next(err)`.

## Actionable Task Map

| Task | Description | Estimated Complexity |
|------|-------------|---------------------|
| 1 | Write failing tests for pagination behaviors (limit, offset, total, backward compat) | small |
| 2 | Write failing tests for validation error cases (negative limit, negative offset, non-numeric) | small |
| 3 | Implement pagination logic in GET /api/books route with limit/offset query params | small |
| 4 | Implement input validation for limit and offset parameters | small |
| 5 | Verify backward compatibility — no params returns plain array | small |

## Acceptance Criteria

- [ ] `GET /api/books` without params returns all books as a plain array (backward compatible)
- [ ] `GET /api/books?limit=5` returns at most 5 books in `{ data, total }` envelope
- [ ] `GET /api/books?limit=5&offset=5` skips first 5 books
- [ ] `GET /api/books?offset=5` without limit returns books from position 6 onward in envelope format
- [ ] Response includes `total` count of all books when pagination is used
- [ ] `total` reflects the full dataset count, not just the page size
- [ ] Invalid limit values (negative, zero, non-integer, non-numeric) return 400 with proper error message
- [ ] Invalid offset values (negative, non-integer, non-numeric) return 400 with proper error message
- [ ] All existing tests pass without modification
- [ ] All quality gates pass (tests, typecheck)
- [ ] No constitutional violations introduced

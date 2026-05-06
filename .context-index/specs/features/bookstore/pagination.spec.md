# Live Spec: Pagination for Book Listing

---
charter: bookstore
status: draft
risk_level: low
milestone: v2
revision: 1
charter-revision: 1
created: 2026-05-06
updated: 2026-05-06
---

## Behavioral Contract

Add pagination support to the `GET /api/books` endpoint using `limit` and `offset` query parameters.

### Preconditions

- The bookstore API is running with seed data loaded
- Books table contains at least 12 records

### Behaviors

1. **When** `GET /api/books` is called without pagination params **then** it returns all books (backward compatible).

2. **When** `GET /api/books?limit=5` is called **then** it returns at most 5 books.

3. **When** `GET /api/books?limit=5&offset=5` is called **then** it returns books 6-10 (skipping the first 5).

4. **When** `GET /api/books?limit=5&offset=100` is called (offset beyond data) **then** it returns an empty array.

5. **When** `GET /api/books?limit=-1` is called **then** it returns 400 with `{ "error": "limit must be a positive integer" }`.

6. **When** `GET /api/books?limit=5` is called **then** the response includes a `total` field with the total count of all books (not just the page).

### Postconditions

- Existing tests continue to pass (no breaking changes to the default behavior)
- Pagination metadata allows clients to compute total pages

### Error Cases

| Condition | Expected Behavior | HTTP Status |
|-----------|-------------------|-------------|
| `limit` is negative or zero | `{ "error": "limit must be a positive integer" }` | 400 |
| `offset` is negative | `{ "error": "offset must be a non-negative integer" }` | 400 |
| `limit` is not a number | `{ "error": "limit must be a positive integer" }` | 400 |

## Acceptance Criteria

- [ ] `GET /api/books` without params returns all books (backward compatible)
- [ ] `GET /api/books?limit=5` returns at most 5 books
- [ ] `GET /api/books?limit=5&offset=5` skips first 5 books
- [ ] Response includes `total` count when pagination is used
- [ ] Invalid limit/offset values return 400 errors
- [ ] All existing tests pass

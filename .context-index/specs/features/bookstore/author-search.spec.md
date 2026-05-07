# Live Spec: Author Search by Name

---
charter: bookstore
status: implemented
risk_level: low
milestone: v2
revision: 1
charter-revision: 1
created: 2026-05-06
updated: 2026-05-06
---

## Behavioral Contract

Add a `GET /api/authors/search?q=<name>` endpoint with case-insensitive ILIKE matching against author names.

### Behaviors

1. **When** `GET /api/authors/search?q=alice` is called **then** it returns authors whose name matches case-insensitively, each with `book_count`.
2. **When** `GET /api/authors/search?q=xyz` is called (no match) **then** it returns an empty array.
3. **When** `GET /api/authors/search` is called without `q` param **then** it returns 400.
4. **When** `GET /api/authors/search?q=` is called with empty `q` **then** it returns 400.

## Acceptance Criteria

- [x] `GET /api/authors/search?q=alice` returns matching authors with book_count
- [x] Search is case-insensitive (ILIKE)
- [x] Empty results return empty array
- [x] Missing or empty `q` returns 400
- [x] All existing tests pass

# Live Spec: Reading Lists

---
charter: bookstore
status: implemented
risk_level: medium
milestone: v2
revision: 1
charter-revision: 1
created: 2026-05-06
updated: 2026-05-06
---

## Behavioral Contract

Allow users to create named lists of books, add/remove books from lists, and share lists via a public URL using share tokens.

### Behaviors

1. `GET /api/reading-lists` returns all reading lists.
2. `POST /api/reading-lists` with `{ "name": "My List" }` creates a list with auto-generated share_token (201).
3. `POST /api/reading-lists` without name returns 400.
4. `GET /api/reading-lists/:id` returns list with its books.
5. `GET /api/reading-lists/:id` for non-existent list returns 404.
6. `GET /api/reading-lists/shared/:token` returns the list via public share URL.
7. `POST /api/reading-lists/:id/books` with `{ "book_id": 1 }` adds a book (201).
8. `POST /api/reading-lists/:id/books` for non-existent list returns 404.
9. `DELETE /api/reading-lists/:id/books/:bookId` removes a book.
10. `DELETE /api/reading-lists/:id/books/:bookId` for non-existent assignment returns 404.

## Acceptance Criteria

- [x] reading_lists and reading_list_books tables created via migration
- [x] CRUD endpoints for reading lists
- [x] Share via token (public URL)
- [x] Add/remove books from lists
- [x] All existing tests pass

# Live Spec: Book Categories/Genres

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

Add a genres table with many-to-many relationship to books, CRUD for genres, book-genre assignment, and genre-based book filtering via `GET /api/books?genre=<genre>`.

### Behaviors

1. `GET /api/genres` returns all genres ordered by id.
2. `POST /api/genres` with `{ "name": "Fiction" }` creates the genre (201).
3. `POST /api/genres` without `name` returns 400.
4. `POST /api/genres` with duplicate name returns 409.
5. `POST /api/genres/:id/books` with `{ "book_id": 1 }` assigns the book (201).
6. `POST /api/genres/:id/books` with duplicate assignment returns 409.
7. `GET /api/books?genre=Fiction` returns only books in that genre.

## Acceptance Criteria

- [x] genres and book_genres tables created via migration
- [x] CRUD endpoints for genres
- [x] Book-genre assignment endpoint
- [x] Genre filter on book listing
- [x] All existing tests pass

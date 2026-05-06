# adev-api-eval

## Overview

A bookstore REST API built with Express, TypeScript, and PostgreSQL. Provides CRUD operations for books, authors, and reviews, with computed average ratings. Uses Docker Compose for database infrastructure and ESM throughout.

## Quick Start

```bash
# Start Postgres
docker compose up -d

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run migrations and seed data
npm run db:migrate

# Start the API
npm start

# Verify
curl http://localhost:3000/health
# => { "status": "ok" }
```

## Architecture

- **Express** routes handle HTTP requests for books, authors, and reviews
- **pg** connection pool manages PostgreSQL connectivity
- **Docker Compose** provides a Postgres 16 instance (the only infrastructure dependency)
- **ESM** module system throughout (`"type": "module"` in package.json)
- **TypeScript** compiled to ES2022 with NodeNext module resolution
- **node:test** built-in test runner with mocked database layer

```
src/
  index.ts              Express app setup, health endpoint
  db.ts                 Postgres connection pool
  migrate.ts            Migration runner
  routes/
    books.ts            Books CRUD with average_rating
    authors.ts          Authors with book_count
    reviews.ts          Review creation with validation
  middleware/
    error-handler.ts    Centralized error responses
migrations/
  001_create_tables.sql Schema DDL
  002_seed_data.sql     Seed data (5 authors, 12 books, 20 reviews)
tests/
  books.test.ts         Book route tests (mocked DB)
  authors.test.ts       Author route tests (mocked DB)
  reviews.test.ts       Review route tests (mocked DB)
```

## TODO Features

1. **Pagination for book listing** (simple) — Add `limit` and `offset` query parameters to `GET /api/books` for paginated results. Exercises: specify, implement.

2. **Author search by name** (simple) — Add `GET /api/authors/search?q=<name>` endpoint with case-insensitive ILIKE matching against author names. Exercises: specify, implement, validate.

3. **Book categories/genres** (medium) — Add a genres table with many-to-many relationship to books, plus a `GET /api/books?genre=<genre>` filter endpoint. Exercises: brainstorm, specify, plan, implement.

4. **Review moderation system** (complex) — Add a status field to reviews (pending/approved/rejected), an admin endpoint to moderate reviews, and update average_rating to only count approved reviews. Exercises: brainstorm, specify, plan, implement, validate.

5. **Reading lists** (medium) — Allow users to create named lists of books, add/remove books from lists, and share lists via a public URL. Exercises: brainstorm, specify, implement, validate.

## License

MIT

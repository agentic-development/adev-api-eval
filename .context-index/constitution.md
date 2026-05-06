# Constitution: adev-api-eval

## Identity

adev-api-eval is a bookstore REST API built with Express, TypeScript, and PostgreSQL. It provides CRUD operations for books, authors, and reviews with computed average ratings.

## Non-Negotiable Principles

1. **Pure ESM** — `"type": "module"` in package.json, all TypeScript compiles to ESM output.
2. **Type safety** — Strict TypeScript with no `any` types in production code.
3. **Centralized error handling** — All route errors flow through the error handler middleware; routes must not send error responses directly except for validation.
4. **Database abstraction** — All SQL queries go through the `db.query()` helper; no direct pool access in route handlers.
5. **Docker-first infrastructure** — PostgreSQL runs via Docker Compose; no local Postgres installation required.

## Coding Standards

### Language and Runtime

- **Primary language:** TypeScript
- **Runtime:** Node.js 20+
- **Package manager:** npm
- **Module system:** ESM

### Conventions

- **Naming:** camelCase for functions/variables, kebab-case for files
- **File structure:** source in `src/`, tests in `tests/`, migrations in `migrations/`
- **Error responses:** Always `{ "error": "<message>" }` with appropriate HTTP status
- **Test strategy:** Unit tests mock the database layer via `db.query`; integration tests use real Postgres

## Architecture Boundaries

### Routes (`src/routes/`)
- Handle HTTP request/response lifecycle
- Validate input, call `db.query()`, format output
- Must not contain business logic beyond validation and query construction

### Database Layer (`src/db.ts`)
- Single connection pool, single `query()` export
- All SQL lives in route handlers (no ORM, no query builder)

### Middleware (`src/middleware/`)
- Error handler catches unhandled errors from routes
- Must handle Postgres-specific error codes (e.g., 23505 for unique constraint)

## Quality Gates

```bash
npm test          # Unit tests with mocked DB
npx tsc --noEmit  # Type checking
```

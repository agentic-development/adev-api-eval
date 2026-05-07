# Implementation Plan: Pagination for Book Listing

> **Methodology:** adev
> **Charter:** .context-index/specs/features/bookstore/charter.md
> **Spec:** .context-index/specs/features/bookstore/pagination.spec.md
> **Review:** PASS (2026-05-06)
> **Platform:** Express 4, TypeScript, Node.js, PostgreSQL

**Goal:** Add limit/offset pagination to `GET /api/books` with backward-compatible response format.

**Architecture:** The existing `GET /api/books` route handler in `src/routes/books.ts` will be extended to parse `limit` and `offset` query parameters. When either is present, the response wraps results in a `{ data, total }` envelope with a COUNT query. When absent, the plain array response is preserved for backward compatibility.

---

## File Structure

**Modify:**
- `src/routes/books.ts:7-16` — Update GET / handler to support pagination params
- `tests/books.test.ts:66-84` — Add pagination test cases

**Reference (read, do not modify):**
- `.context-index/specs/features/bookstore/pagination.spec.md` — Behavioral contract
- `src/db.ts` — db.query() interface

## Context Packets

### Task 1 Context
- Spec: `.context-index/specs/features/bookstore/pagination.spec.md` (behaviors 7-8, error cases)
- Source: `src/routes/books.ts` (existing GET / handler pattern)
- Source: `tests/books.test.ts` (existing test patterns, mock setup)

### Task 2 Context
- Spec: `.context-index/specs/features/bookstore/pagination.spec.md` (behaviors 1-6)
- Source: `src/routes/books.ts` (existing GET / handler)
- Source: `src/db.ts` (db.query interface for COUNT + LIMIT/OFFSET)

### Task 3 Context
- Spec: `.context-index/specs/features/bookstore/pagination.spec.md` (all acceptance criteria)
- Source: `tests/books.test.ts` (verify existing tests unchanged)

## Parallelization

- Group A (sequential): Task 1 → Task 2 → Task 3
- All tasks modify the same files (`src/routes/books.ts`, `tests/books.test.ts`), so no parallelization is possible.

## Task Summary

| # | Title | Complexity | Strategy | Depends On | Files |
|---|-------|-----------|----------|------------|-------|
| 1 | Pagination validation and error tests | small | unit | — | 0 create, 1 modify |
| 2 | Pagination logic with limit/offset/total | small | unit | Task 1 | 0 create, 2 modify |
| 3 | Backward compatibility verification | small | unit | Task 2 | 0 create, 0 modify |

### Task 1: Pagination Validation and Error Tests [specialist: none]

**Charter capability:** Pagination
**Strategy:** unit (source: fallback, confidence: high)
**Files:**
- Modify: `tests/books.test.ts`
- Modify: `src/routes/books.ts:7-16`

**Tests:** `tests/books.test.ts`

- [x] **Write failing tests**

Add test cases for validation error scenarios in `tests/books.test.ts`:

```typescript
describe("GET /api/books pagination validation", () => {
  it("returns 400 for negative limit", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=-1");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "limit must be a positive integer" });
  });

  it("returns 400 for zero limit", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=0");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "limit must be a positive integer" });
  });

  it("returns 400 for non-numeric limit", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=abc");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "limit must be a positive integer" });
  });

  it("returns 400 for float limit", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=2.5");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "limit must be a positive integer" });
  });

  it("returns 400 for negative offset", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?offset=-1");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "offset must be a non-negative integer" });
  });

  it("returns 400 for non-numeric offset", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/books?offset=abc");
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "offset must be a non-negative integer" });
  });
});
```

- [x] **Verify tests fail**

Run: `npm run build && npm test`
Expected: FAIL — validation not yet implemented, routes return 200 instead of 400.

- [x] **Implement validation**

In `src/routes/books.ts`, add validation at the start of the GET / handler:

```typescript
// Parse and validate pagination params
const limitParam = req.query.limit as string | undefined;
const offsetParam = req.query.offset as string | undefined;

if (limitParam !== undefined) {
  const limit = Number(limitParam);
  if (!Number.isInteger(limit) || limit < 1) {
    res.status(400).json({ error: "limit must be a positive integer" });
    return;
  }
}

if (offsetParam !== undefined) {
  const offset = Number(offsetParam);
  if (!Number.isInteger(offset) || offset < 0) {
    res.status(400).json({ error: "offset must be a non-negative integer" });
    return;
  }
}
```

- [x] **Verify tests pass**

Run: `npm run build && npm test`
Expected: PASS — all validation tests pass, existing tests still pass.

- [x] **Commit**

```bash
git add src/routes/books.ts tests/books.test.ts
git commit -m "feat(routes): add pagination input validation for GET /api/books"
```

### Task 2: Pagination Logic with Limit/Offset/Total [specialist: none]

**Charter capability:** Pagination
**Strategy:** unit (source: fallback, confidence: high)
**Depends on:** Task 1
**Files:**
- Modify: `src/routes/books.ts:7-16`
- Modify: `tests/books.test.ts`

**Tests:** `tests/books.test.ts`

- [x] **Write failing tests**

Add pagination behavior tests in `tests/books.test.ts`:

```typescript
describe("GET /api/books pagination", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns paginated results with limit", async () => {
    const allBooks = Array.from({ length: 12 }, (_, i) => ({
      id: i + 1, title: `Book ${i + 1}`, author_id: 1, published_year: 2023, isbn: `978-0-${i}`
    }));
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [{ count: "12" }] };
      return { rows: allBooks.slice(0, 5) };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=5");

    assert.equal(res.status, 200);
    const body = res.body as { data: unknown[]; total: number };
    assert.equal(body.data.length, 5);
    assert.equal(body.total, 12);
  });

  it("returns paginated results with limit and offset", async () => {
    const pageBooks = Array.from({ length: 5 }, (_, i) => ({
      id: i + 6, title: `Book ${i + 6}`, author_id: 1, published_year: 2023, isbn: `978-0-${i + 5}`
    }));
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [{ count: "12" }] };
      return { rows: pageBooks };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=5&offset=5");

    assert.equal(res.status, 200);
    const body = res.body as { data: unknown[]; total: number };
    assert.equal(body.data.length, 5);
    assert.equal(body.total, 12);
  });

  it("returns empty data when offset exceeds total", async () => {
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [{ count: "12" }] };
      return { rows: [] };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/books?limit=5&offset=100");

    assert.equal(res.status, 200);
    const body = res.body as { data: unknown[]; total: number };
    assert.equal(body.data.length, 0);
    assert.equal(body.total, 12);
  });

  it("returns envelope format with offset only", async () => {
    const books = Array.from({ length: 7 }, (_, i) => ({
      id: i + 6, title: `Book ${i + 6}`, author_id: 1, published_year: 2023, isbn: `978-0-${i + 5}`
    }));
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [{ count: "12" }] };
      return { rows: books };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/books?offset=5");

    assert.equal(res.status, 200);
    const body = res.body as { data: unknown[]; total: number };
    assert.ok(Array.isArray(body.data));
    assert.equal(body.total, 12);
  });
});
```

- [x] **Verify tests fail**

Run: `npm run build && npm test`
Expected: FAIL — pagination logic not yet implemented, response is plain array.

- [x] **Implement pagination logic**

Update the GET / handler in `src/routes/books.ts` to add pagination query construction and envelope response:

```typescript
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limitParam = req.query.limit as string | undefined;
    const offsetParam = req.query.offset as string | undefined;

    // Validate params
    if (limitParam !== undefined) {
      const limit = Number(limitParam);
      if (!Number.isInteger(limit) || limit < 1) {
        res.status(400).json({ error: "limit must be a positive integer" });
        return;
      }
    }
    if (offsetParam !== undefined) {
      const offset = Number(offsetParam);
      if (!Number.isInteger(offset) || offset < 0) {
        res.status(400).json({ error: "offset must be a non-negative integer" });
        return;
      }
    }

    const isPaginated = limitParam !== undefined || offsetParam !== undefined;

    if (isPaginated) {
      const countResult = await db.query("SELECT COUNT(*)::integer AS count FROM books");
      const total = countResult.rows[0].count;

      let sql = "SELECT id, title, author_id, published_year, isbn FROM books ORDER BY id";
      const params: unknown[] = [];
      let paramIndex = 1;

      if (limitParam !== undefined) {
        sql += ` LIMIT $${paramIndex}`;
        params.push(Number(limitParam));
        paramIndex++;
      }
      if (offsetParam !== undefined) {
        sql += ` OFFSET $${paramIndex}`;
        params.push(Number(offsetParam));
      }

      const result = await db.query(sql, params);
      res.json({ data: result.rows, total });
    } else {
      const result = await db.query(
        "SELECT id, title, author_id, published_year, isbn FROM books ORDER BY id"
      );
      res.json(result.rows);
    }
  } catch (err) {
    next(err);
  }
});
```

- [x] **Verify tests pass**

Run: `npm run build && npm test`
Expected: PASS — all pagination tests pass, existing tests still pass.

- [x] **Commit**

```bash
git add src/routes/books.ts tests/books.test.ts
git commit -m "feat(routes): implement pagination with limit/offset/total for GET /api/books"
```

### Task 3: Backward Compatibility Verification [specialist: none]

**Charter capability:** Pagination
**Strategy:** unit (source: fallback, confidence: high)
**Depends on:** Task 2
**Files:**
- No new files

**Tests:** `tests/books.test.ts`

- [x] **Verify existing test: GET /api/books returns array**

Confirm the existing test "returns array of books" still passes and returns a plain array (not envelope).

Run: `npm run build && npm test`
Expected: PASS — all 10+ original tests still pass.

- [x] **Commit** (if any fixups needed)

```bash
git commit -m "test(routes): verify backward compatibility for unpaginated GET /api/books"
```

---

## Quality Gates

After all tasks are complete, run the full quality gate suite:

- [x] Tests pass: `npm test`
- [x] Type check passes: `npx tsc --noEmit`
- [x] All acceptance criteria from spec satisfied

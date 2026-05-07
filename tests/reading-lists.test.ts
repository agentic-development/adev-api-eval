import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db.js";
import express from "express";
import readingListsRouter from "../src/routes/reading-lists.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import http from "node:http";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/reading-lists", readingListsRouter);
  app.use(errorHandler);
  return app;
}

async function request(
  app: express.Express,
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        server.close();
        reject(new Error("Failed to get server address"));
        return;
      }

      const options: http.RequestOptions = {
        hostname: "localhost",
        port: addr.port,
        path,
        method,
        headers: { "Content-Type": "application/json" },
      };

      const req = http.request(options, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          server.close();
          try {
            resolve({ status: res.statusCode!, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode!, body: data });
          }
        });
      });

      req.on("error", (err) => {
        server.close();
        reject(err);
      });

      if (body) {
        req.write(JSON.stringify(body));
      }
      req.end();
    });
  });
}

describe("GET /api/reading-lists", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns array of reading lists", async () => {
    const mockLists = [
      { id: 1, name: "My Favorites", description: "Best books", share_token: "abc123", created_at: "2026-01-01" },
    ];
    mock.method(db, "query", async () => ({ rows: mockLists }));

    const app = createApp();
    const res = await request(app, "GET", "/api/reading-lists");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, mockLists);
  });
});

describe("POST /api/reading-lists", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("creates a reading list and returns 201", async () => {
    const newList = { id: 1, name: "My List", description: null, share_token: "abc123", created_at: "2026-01-01" };
    mock.method(db, "query", async () => ({ rows: [newList] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/reading-lists", { name: "My List" });

    assert.equal(res.status, 201);
    const body = res.body as Record<string, unknown>;
    assert.equal(body.name, "My List");
  });

  it("returns 400 when name is missing", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/reading-lists", {});

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "name is required" });
  });
});

describe("GET /api/reading-lists/:id", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns reading list with books", async () => {
    const mockList = { id: 1, name: "My List", description: null, share_token: "abc123", created_at: "2026-01-01" };
    const mockBooks = [
      { id: 1, title: "Test Book", author_id: 1, published_year: 2023, isbn: "978-0-0000-0001" },
    ];
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [mockList] };
      return { rows: mockBooks };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/reading-lists/1");

    assert.equal(res.status, 200);
    const body = res.body as Record<string, unknown>;
    assert.equal(body.name, "My List");
    assert.ok(Array.isArray(body.books));
  });

  it("returns 404 for non-existent reading list", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "GET", "/api/reading-lists/999");

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Reading list not found" });
  });
});

describe("GET /api/reading-lists/shared/:token", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns shared reading list with books", async () => {
    const mockList = { id: 1, name: "My List", description: null, share_token: "abc123", created_at: "2026-01-01" };
    const mockBooks = [
      { id: 1, title: "Test Book", author_id: 1, published_year: 2023, isbn: "978-0-0000-0001" },
    ];
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [mockList] };
      return { rows: mockBooks };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/reading-lists/shared/abc123");

    assert.equal(res.status, 200);
    const body = res.body as Record<string, unknown>;
    assert.equal(body.share_token, "abc123");
    assert.ok(Array.isArray(body.books));
  });

  it("returns 404 for invalid share token", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "GET", "/api/reading-lists/shared/invalid");

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Reading list not found" });
  });
});

describe("POST /api/reading-lists/:id/books", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("adds a book to a reading list and returns 201", async () => {
    const assignment = { reading_list_id: 1, book_id: 1 };
    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [{ id: 1 }] }; // list exists check
      return { rows: [assignment] };
    });

    const app = createApp();
    const res = await request(app, "POST", "/api/reading-lists/1/books", { book_id: 1 });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body, assignment);
  });

  it("returns 400 when book_id is missing", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/reading-lists/1/books", {});

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "book_id is required" });
  });

  it("returns 404 for non-existent reading list", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/reading-lists/999/books", { book_id: 1 });

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Reading list not found" });
  });
});

describe("DELETE /api/reading-lists/:id/books/:bookId", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("removes a book from a reading list", async () => {
    mock.method(db, "query", async () => ({ rows: [{ reading_list_id: 1, book_id: 1 }] }));

    const app = createApp();
    const res = await request(app, "DELETE", "/api/reading-lists/1/books/1");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { message: "Book removed from reading list" });
  });

  it("returns 404 when book is not in the reading list", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "DELETE", "/api/reading-lists/1/books/999");

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Book not found in this reading list" });
  });
});

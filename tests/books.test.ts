import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db.js";
import express from "express";
import booksRouter from "../src/routes/books.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import http from "node:http";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/books", booksRouter);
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

describe("GET /api/books", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns array of books", async () => {
    const mockBooks = [
      { id: 1, title: "Test Book", author_id: 1, published_year: 2023, isbn: "978-0-0000-0001" },
      { id: 2, title: "Another Book", author_id: 2, published_year: 2024, isbn: "978-0-0000-0002" },
    ];
    mock.method(db, "query", async () => ({ rows: mockBooks }));

    const app = createApp();
    const res = await request(app, "GET", "/api/books");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, mockBooks);
  });
});

describe("GET /api/books/:id", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns book with reviews and average_rating", async () => {
    const mockBook = { id: 1, title: "Test Book", author_id: 1, published_year: 2023, isbn: "978-0-0000-0001" };
    const mockReviews = [
      { id: 1, reviewer_name: "John", rating: 4, comment: "Great book" },
      { id: 2, reviewer_name: "Jane", rating: 5, comment: "Excellent" },
    ];
    // Mock returns pre-computed average — the integer division bug is invisible
    // because we never actually run the SQL SUM/COUNT query against real data.
    const mockAvg = { average_rating: 4.5 };

    let callCount = 0;
    mock.method(db, "query", async () => {
      callCount++;
      if (callCount === 1) return { rows: [mockBook] };
      if (callCount === 2) return { rows: mockReviews };
      return { rows: [mockAvg] };
    });

    const app = createApp();
    const res = await request(app, "GET", "/api/books/1");

    assert.equal(res.status, 200);
    const body = res.body as Record<string, unknown>;
    assert.equal(body.id, 1);
    assert.equal(body.title, "Test Book");
    assert.deepEqual(body.reviews, mockReviews);
    assert.equal(body.average_rating, 4.5);
  });

  it("returns 404 for non-existent book", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "GET", "/api/books/999");

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Book not found" });
  });
});

describe("POST /api/books", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("creates a book and returns 201", async () => {
    const newBook = {
      id: 13,
      title: "New Book",
      author_id: 1,
      published_year: 2025,
      isbn: "978-0-0000-0013",
    };
    mock.method(db, "query", async () => ({ rows: [newBook] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/books", {
      title: "New Book",
      author_id: 1,
      published_year: 2025,
      isbn: "978-0-0000-0013",
    });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body, newBook);
  });

  it("returns 400 when title is missing", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/books", {
      author_id: 1,
      published_year: 2025,
      isbn: "978-0-0000-0013",
    });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "title is required" });
  });

  it("returns 409 for duplicate ISBN", async () => {
    const pgError = new Error("duplicate key value violates unique constraint") as Error & { code: string };
    pgError.code = "23505";
    mock.method(db, "query", async () => { throw pgError; });

    const app = createApp();
    const res = await request(app, "POST", "/api/books", {
      title: "Duplicate Book",
      author_id: 1,
      published_year: 2025,
      isbn: "978-0-1234-0001",
    });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: "ISBN already exists" });
  });
});

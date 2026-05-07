import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db.js";
import express from "express";
import genresRouter from "../src/routes/genres.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import http from "node:http";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/genres", genresRouter);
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

describe("GET /api/genres", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns array of genres", async () => {
    const mockGenres = [
      { id: 1, name: "Fiction" },
      { id: 2, name: "Science Fiction" },
    ];
    mock.method(db, "query", async () => ({ rows: mockGenres }));

    const app = createApp();
    const res = await request(app, "GET", "/api/genres");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, mockGenres);
  });
});

describe("POST /api/genres", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("creates a genre and returns 201", async () => {
    const newGenre = { id: 1, name: "Fiction" };
    mock.method(db, "query", async () => ({ rows: [newGenre] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/genres", { name: "Fiction" });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body, newGenre);
  });

  it("returns 400 when name is missing", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/genres", {});

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "name is required" });
  });

  it("returns 409 for duplicate genre name", async () => {
    const pgError = new Error("duplicate key value violates unique constraint") as Error & { code: string };
    pgError.code = "23505";
    mock.method(db, "query", async () => { throw pgError; });

    const app = createApp();
    const res = await request(app, "POST", "/api/genres", { name: "Fiction" });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: "Genre already exists" });
  });
});

describe("POST /api/genres/:id/books", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("assigns a book to a genre and returns 201", async () => {
    const assignment = { book_id: 1, genre_id: 1 };
    mock.method(db, "query", async () => ({ rows: [assignment] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/genres/1/books", { book_id: 1 });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body, assignment);
  });

  it("returns 400 when book_id is missing", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/genres/1/books", {});

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "book_id is required" });
  });

  it("returns 409 for duplicate book-genre assignment", async () => {
    const pgError = new Error("duplicate key value violates unique constraint") as Error & { code: string };
    pgError.code = "23505";
    mock.method(db, "query", async () => { throw pgError; });

    const app = createApp();
    const res = await request(app, "POST", "/api/genres/1/books", { book_id: 1 });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: "Book already assigned to this genre" });
  });
});

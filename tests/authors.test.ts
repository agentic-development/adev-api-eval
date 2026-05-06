import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db.js";
import express from "express";
import authorsRouter from "../src/routes/authors.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import http from "node:http";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/authors", authorsRouter);
  app.use(errorHandler);
  return app;
}

async function request(
  app: express.Express,
  method: string,
  path: string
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

      req.end();
    });
  });
}

describe("GET /api/authors", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("returns array of authors with book_count", async () => {
    const mockAuthors = [
      { id: 1, name: "Alice Martin", bio: "Author of several bestselling novels.", book_count: 3 },
      { id: 2, name: "Bob Chen", bio: "Science fiction writer.", book_count: 2 },
    ];
    mock.method(db, "query", async () => ({ rows: mockAuthors }));

    const app = createApp();
    const res = await request(app, "GET", "/api/authors");

    assert.equal(res.status, 200);
    const body = res.body as Array<Record<string, unknown>>;
    assert.equal(body.length, 2);
    assert.equal(body[0].name, "Alice Martin");
    assert.equal(body[0].book_count, 3);
    assert.equal(body[1].name, "Bob Chen");
    assert.equal(body[1].book_count, 2);
  });
});

describe("GET /api/authors/search", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("searches authors by name case-insensitively", async () => {
    const mockAuthors = [
      { id: 1, name: "Alice Martin", bio: "Author of several bestselling novels.", book_count: 3 },
    ];
    const queryMock = mock.method(db, "query", async () => ({ rows: mockAuthors }));

    const app = createApp();
    const res = await request(app, "GET", "/api/authors/search?q=alice");

    assert.equal(res.status, 200);
    const body = res.body as Array<Record<string, unknown>>;
    assert.equal(body.length, 1);
    assert.equal(body[0].name, "Alice Martin");
    // Verify the query uses ILIKE
    const call = queryMock.mock.calls[0];
    const sql = call.arguments[0] as string;
    assert.ok(sql.includes("ILIKE"), "Query should use ILIKE for case-insensitive search");
    const params = call.arguments[1] as unknown[];
    assert.equal(params[0], "%alice%");
  });

  it("returns empty array when no authors match", async () => {
    mock.method(db, "query", async () => ({ rows: [] }));

    const app = createApp();
    const res = await request(app, "GET", "/api/authors/search?q=nonexistent");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });

  it("returns 400 when q parameter is missing", async () => {
    const app = createApp();
    const res = await request(app, "GET", "/api/authors/search");

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "q query parameter is required" });
  });
});

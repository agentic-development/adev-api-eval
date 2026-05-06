import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db.js";
import express from "express";
import reviewsRouter from "../src/routes/reviews.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import http from "node:http";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/reviews", reviewsRouter);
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

describe("POST /api/reviews", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it("creates a review and returns 201", async () => {
    const newReview = {
      id: 21,
      book_id: 1,
      reviewer_name: "Test User",
      rating: 4,
      comment: "A great read.",
    };
    mock.method(db, "query", async () => ({ rows: [newReview] }));

    const app = createApp();
    const res = await request(app, "POST", "/api/reviews", {
      book_id: 1,
      reviewer_name: "Test User",
      rating: 4,
      comment: "A great read.",
    });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body, newReview);
  });

  it("returns 400 when rating is greater than 5", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/reviews", {
      book_id: 1,
      reviewer_name: "Test User",
      rating: 6,
      comment: "Invalid rating.",
    });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "rating must be between 1 and 5" });
  });

  it("returns 400 when rating is less than 1", async () => {
    const app = createApp();
    const res = await request(app, "POST", "/api/reviews", {
      book_id: 1,
      reviewer_name: "Test User",
      rating: 0,
      comment: "Invalid rating.",
    });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: "rating must be between 1 and 5" });
  });
});

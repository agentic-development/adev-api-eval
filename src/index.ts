import express from "express";
import { pool } from "./db.js";
import booksRouter from "./routes/books.js";
import authorsRouter from "./routes/authors.js";
import reviewsRouter from "./routes/reviews.js";
import genresRouter from "./routes/genres.js";
import readingListsRouter from "./routes/reading-lists.js";
import { errorHandler } from "./middleware/error-handler.js";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ error: "Service unavailable" });
  }
});

app.use("/api/books", booksRouter);
app.use("/api/authors", authorsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/genres", genresRouter);
app.use("/api/reading-lists", readingListsRouter);

app.use(errorHandler);

export const server = app.listen(PORT, () => {
  console.log(`Bookstore API listening on port ${PORT}`);
});

export default app;

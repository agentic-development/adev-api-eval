import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// GET /api/books — list all books
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query(
      "SELECT id, title, author_id, published_year, isbn FROM books ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/books/:id — get book with reviews and average_rating
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookResult = await db.query(
      "SELECT id, title, author_id, published_year, isbn FROM books WHERE id = $1",
      [req.params.id]
    );

    if (bookResult.rows.length === 0) {
      res.status(404).json({ error: "Book not found" });
      return;
    }

    const book = bookResult.rows[0];

    const reviewsResult = await db.query(
      "SELECT id, reviewer_name, rating, comment FROM reviews WHERE book_id = $1 ORDER BY id",
      [req.params.id]
    );

    // PLANTED BUG: Integer division truncates the average rating.
    // Uses SUM(rating) / COUNT(*) instead of AVG(rating) or SUM(rating)::float / COUNT(*).
    // For a book with ratings [2, 3]: SUM=5, COUNT=2, 5/2=2 (should be 2.5).
    const avgResult = await db.query(
      "SELECT SUM(rating) / COUNT(*) as average_rating FROM reviews WHERE book_id = $1",
      [req.params.id]
    );

    const averageRating = avgResult.rows[0]?.average_rating ?? null;

    res.json({
      ...book,
      reviews: reviewsResult.rows,
      average_rating: averageRating,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/books — create a new book
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, author_id, published_year, isbn } = req.body;

    if (!title) {
      res.status(400).json({ error: "title is required" });
      return;
    }
    if (!author_id) {
      res.status(400).json({ error: "author_id is required" });
      return;
    }
    if (!published_year) {
      res.status(400).json({ error: "published_year is required" });
      return;
    }
    if (!isbn) {
      res.status(400).json({ error: "isbn is required" });
      return;
    }

    const result = await db.query(
      "INSERT INTO books (title, author_id, published_year, isbn) VALUES ($1, $2, $3, $4) RETURNING id, title, author_id, published_year, isbn",
      [title, author_id, published_year, isbn]
    );

    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "23505"
    ) {
      res.status(409).json({ error: "ISBN already exists" });
      return;
    }
    next(err);
  }
});

export default router;

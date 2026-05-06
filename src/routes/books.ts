import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// GET /api/books — list books with optional pagination and genre filter
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : undefined;
    const genre = req.query.genre as string | undefined;

    if (limit !== undefined && (isNaN(limit) || limit < 1)) {
      res.status(400).json({ error: "limit must be a positive integer" });
      return;
    }
    if (offset !== undefined && (isNaN(offset) || offset < 0)) {
      res.status(400).json({ error: "offset must be a non-negative integer" });
      return;
    }

    let query: string;
    const params: unknown[] = [];
    let paramIndex = 1;

    if (genre) {
      query = `SELECT DISTINCT b.id, b.title, b.author_id, b.published_year, b.isbn
               FROM books b
               JOIN book_genres bg ON bg.book_id = b.id
               JOIN genres g ON g.id = bg.genre_id
               WHERE LOWER(g.name) = LOWER($${paramIndex})
               ORDER BY b.id`;
      params.push(genre);
      paramIndex++;
    } else {
      query = "SELECT id, title, author_id, published_year, isbn FROM books ORDER BY id";
    }

    if (limit !== undefined) {
      query += ` LIMIT $${paramIndex}`;
      params.push(limit);
      paramIndex++;
    }
    if (offset !== undefined) {
      query += ` OFFSET $${paramIndex}`;
      params.push(offset);
      paramIndex++;
    }

    const result = await db.query(query, params.length > 0 ? params : undefined);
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
      "SELECT id, reviewer_name, rating, comment, status FROM reviews WHERE book_id = $1 ORDER BY id",
      [req.params.id]
    );

    const avgResult = await db.query(
      "SELECT AVG(rating)::float as average_rating FROM reviews WHERE book_id = $1 AND status = 'approved'",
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

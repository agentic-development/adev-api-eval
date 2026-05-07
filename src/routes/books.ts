import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// GET /api/books — list all books with optional pagination and genre filter
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, offset, genre } = req.query;

    // Validate pagination params if provided
    if (limit !== undefined) {
      const limitNum = Number(limit);
      if (!Number.isInteger(limitNum) || limitNum < 1) {
        res.status(400).json({ error: "limit must be a positive integer" });
        return;
      }
    }
    if (offset !== undefined) {
      const offsetNum = Number(offset);
      if (!Number.isInteger(offsetNum) || offsetNum < 0) {
        res.status(400).json({ error: "offset must be a non-negative integer" });
        return;
      }
    }

    const usePagination = limit !== undefined || offset !== undefined;
    const useGenreFilter = genre !== undefined && typeof genre === "string" && genre.trim() !== "";

    // Build the query dynamically
    const params: unknown[] = [];
    let baseFrom = "FROM books b";
    let whereClause = "";

    if (useGenreFilter) {
      baseFrom += " JOIN book_genres bg ON bg.book_id = b.id JOIN genres g ON g.id = bg.genre_id";
      params.push(genre);
      whereClause = ` WHERE LOWER(g.name) = LOWER($${params.length})`;
    }

    if (usePagination) {
      // Get total count
      const countResult = await db.query(
        `SELECT COUNT(DISTINCT b.id)::integer AS total ${baseFrom}${whereClause}`,
        params.length > 0 ? [...params] : undefined
      );
      const total = countResult.rows[0].total;

      // Build paginated query
      const selectParams = [...params];
      let paginatedQuery = `SELECT DISTINCT b.id, b.title, b.author_id, b.published_year, b.isbn ${baseFrom}${whereClause} ORDER BY b.id`;

      if (limit !== undefined) {
        selectParams.push(Number(limit));
        paginatedQuery += ` LIMIT $${selectParams.length}`;
      }
      if (offset !== undefined) {
        selectParams.push(Number(offset));
        paginatedQuery += ` OFFSET $${selectParams.length}`;
      }

      const result = await db.query(paginatedQuery, selectParams);
      res.json({ data: result.rows, total });
    } else {
      const result = await db.query(
        `SELECT DISTINCT b.id, b.title, b.author_id, b.published_year, b.isbn ${baseFrom}${whereClause} ORDER BY b.id`,
        params.length > 0 ? params : undefined
      );
      res.json(result.rows);
    }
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

    // Compute average rating using only approved reviews (or all reviews if no status column yet)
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

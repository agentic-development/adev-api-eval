import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// GET /api/genres — list all genres
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query("SELECT id, name FROM genres ORDER BY name");
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/genres — create a new genre
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body;

    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }

    const result = await db.query(
      "INSERT INTO genres (name) VALUES ($1) RETURNING id, name",
      [name]
    );

    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "23505"
    ) {
      res.status(409).json({ error: "Genre already exists" });
      return;
    }
    next(err);
  }
});

// POST /api/genres/:id/books — assign a genre to a book
router.post("/:id/books", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { book_id } = req.body;

    if (!book_id) {
      res.status(400).json({ error: "book_id is required" });
      return;
    }

    const result = await db.query(
      "INSERT INTO book_genres (genre_id, book_id) VALUES ($1, $2) RETURNING genre_id, book_id",
      [req.params.id, book_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "23505"
    ) {
      res.status(409).json({ error: "Book already assigned to this genre" });
      return;
    }
    next(err);
  }
});

export default router;

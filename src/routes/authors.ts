import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// GET /api/authors — list all authors with book_count
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query(
      `SELECT a.id, a.name, a.bio,
              (SELECT COUNT(*) FROM books b WHERE b.author_id = a.id)::integer AS book_count
       FROM authors a
       ORDER BY a.id`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/authors/search?q=<name> — search authors by name (case-insensitive)
router.get("/search", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q } = req.query;

    if (!q || (typeof q === "string" && q.trim() === "")) {
      res.status(400).json({ error: "q parameter is required" });
      return;
    }

    const result = await db.query(
      `SELECT a.id, a.name, a.bio,
              (SELECT COUNT(*) FROM books b WHERE b.author_id = a.id)::integer AS book_count
       FROM authors a
       WHERE a.name ILIKE $1
       ORDER BY a.id`,
      [`%${q}%`]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

export default router;

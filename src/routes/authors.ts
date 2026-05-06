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

export default router;

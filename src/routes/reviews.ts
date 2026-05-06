import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// POST /api/reviews — create a new review
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { book_id, reviewer_name, rating, comment } = req.body;

    if (!book_id) {
      res.status(400).json({ error: "book_id is required" });
      return;
    }
    if (!reviewer_name) {
      res.status(400).json({ error: "reviewer_name is required" });
      return;
    }
    if (rating === undefined || rating === null) {
      res.status(400).json({ error: "rating is required" });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: "rating must be between 1 and 5" });
      return;
    }
    if (!comment) {
      res.status(400).json({ error: "comment is required" });
      return;
    }

    const result = await db.query(
      "INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES ($1, $2, $3, $4) RETURNING id, book_id, reviewer_name, rating, comment",
      [book_id, reviewer_name, rating, comment]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;

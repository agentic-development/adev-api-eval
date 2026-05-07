import { Router, Request, Response, NextFunction } from "express";
import { db } from "../db.js";

const router = Router();

// POST /api/reviews — create a new review (defaults to pending status)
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
      "INSERT INTO reviews (book_id, reviewer_name, rating, comment, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id, book_id, reviewer_name, rating, comment, status",
      [book_id, reviewer_name, rating, comment]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/reviews/pending — list all pending reviews (admin)
router.get("/pending", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query(
      "SELECT id, book_id, reviewer_name, rating, comment, status FROM reviews WHERE status = 'pending' ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/reviews/:id/moderate — approve or reject a review
router.patch("/:id/moderate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;

    if (!status || !["approved", "rejected"].includes(status)) {
      res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
      return;
    }

    const result = await db.query(
      "UPDATE reviews SET status = $1 WHERE id = $2 RETURNING id, book_id, reviewer_name, rating, comment, status",
      [status, req.params.id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Review not found" });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;

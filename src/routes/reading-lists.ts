import { Router, Request, Response, NextFunction } from "express";
import { randomBytes } from "node:crypto";
import { db } from "../db.js";

const router = Router();

// GET /api/reading-lists — list all reading lists
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query(
      "SELECT id, name, description, share_token, created_at FROM reading_lists ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/reading-lists — create a new reading list
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }

    const shareToken = randomBytes(16).toString("hex");

    const result = await db.query(
      "INSERT INTO reading_lists (name, description, share_token) VALUES ($1, $2, $3) RETURNING id, name, description, share_token, created_at",
      [name, description || null, shareToken]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/reading-lists/shared/:token — get a reading list by share token (public)
router.get("/shared/:token", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listResult = await db.query(
      "SELECT id, name, description, share_token, created_at FROM reading_lists WHERE share_token = $1",
      [req.params.token]
    );

    if (listResult.rows.length === 0) {
      res.status(404).json({ error: "Reading list not found" });
      return;
    }

    const list = listResult.rows[0];

    const booksResult = await db.query(
      `SELECT b.id, b.title, b.author_id, b.published_year, b.isbn
       FROM books b
       JOIN reading_list_books rlb ON rlb.book_id = b.id
       WHERE rlb.reading_list_id = $1
       ORDER BY b.id`,
      [list.id]
    );

    res.json({ ...list, books: booksResult.rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/reading-lists/:id — get a reading list with its books
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listResult = await db.query(
      "SELECT id, name, description, share_token, created_at FROM reading_lists WHERE id = $1",
      [req.params.id]
    );

    if (listResult.rows.length === 0) {
      res.status(404).json({ error: "Reading list not found" });
      return;
    }

    const list = listResult.rows[0];

    const booksResult = await db.query(
      `SELECT b.id, b.title, b.author_id, b.published_year, b.isbn
       FROM books b
       JOIN reading_list_books rlb ON rlb.book_id = b.id
       WHERE rlb.reading_list_id = $1
       ORDER BY b.id`,
      [list.id]
    );

    res.json({ ...list, books: booksResult.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/reading-lists/:id/books — add a book to a reading list
router.post("/:id/books", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { book_id } = req.body;

    if (!book_id) {
      res.status(400).json({ error: "book_id is required" });
      return;
    }

    // Verify the reading list exists
    const listResult = await db.query(
      "SELECT id FROM reading_lists WHERE id = $1",
      [req.params.id]
    );

    if (listResult.rows.length === 0) {
      res.status(404).json({ error: "Reading list not found" });
      return;
    }

    const result = await db.query(
      "INSERT INTO reading_list_books (reading_list_id, book_id) VALUES ($1, $2) RETURNING reading_list_id, book_id",
      [req.params.id, book_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "23505"
    ) {
      res.status(409).json({ error: "Book already in this reading list" });
      return;
    }
    next(err);
  }
});

// DELETE /api/reading-lists/:id/books/:bookId — remove a book from a reading list
router.delete("/:id/books/:bookId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await db.query(
      "DELETE FROM reading_list_books WHERE reading_list_id = $1 AND book_id = $2 RETURNING reading_list_id, book_id",
      [req.params.id, req.params.bookId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Book not found in this reading list" });
      return;
    }

    res.json({ message: "Book removed from reading list" });
  } catch (err) {
    next(err);
  }
});

export default router;

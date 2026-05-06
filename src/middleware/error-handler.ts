import { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle PostgreSQL connection errors
  if ("code" in err && (err as { code: string }).code === "ECONNREFUSED") {
    res.status(503).json({ error: "Service unavailable" });
    return;
  }

  // Handle other PostgreSQL errors that indicate DB is down
  if (
    err.message &&
    (err.message.includes("connection") || err.message.includes("ECONNREFUSED"))
  ) {
    res.status(503).json({ error: "Service unavailable" });
    return;
  }

  // Default: internal server error
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
}

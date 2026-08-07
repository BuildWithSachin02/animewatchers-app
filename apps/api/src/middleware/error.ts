import type { NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ success: false, error: "Route not found" });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ success: false, error: err.message });
    return;
  }
  if (err instanceof Error && err.name === "PrismaClientKnownRequestError") {
    res.status(400).json({ success: false, error: "Database constraint violation" });
    return;
  }
  console.error("[error]", err);
  res.status(500).json({ success: false, error: "Internal server error" });
}

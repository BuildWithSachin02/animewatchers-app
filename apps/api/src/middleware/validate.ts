import type { ZodSchema } from "zod";
import type { NextFunction, Request, Response } from "express";

export function validate<T>(schema: ZodSchema<T>, source: "body" | "query" | "params" = "body") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      res.status(400).json({
        success: false,
        error: firstIssue ? `${firstIssue.path.join(".") || source}: ${firstIssue.message}` : "Invalid input",
      });
      return;
    }
    (req as unknown as Record<string, unknown>)[source] = result.data;
    next();
  };
}

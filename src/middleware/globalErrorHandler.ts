import type { NextFunction, Request, Response } from "express";

export const globalErrorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const message = error instanceof Error ? error.message : "Internal server error";
  return res.status(500).json({ success: false, message, error: message });
};

import type { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error('[HTTP Error]', err);
  res.status(500).json({
    ok: false,
    code: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred.',
  });
}

import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, DEFAULT_ERROR_MESSAGES, formatZodFields } from '../lib/errors.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.status === 400 && err.fields ? { fields: err.fields } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const fields = formatZodFields(err);
    const firstMessage = Object.values(fields)[0] ?? DEFAULT_ERROR_MESSAGES.VALIDATION_ERROR;
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: firstMessage,
        fields,
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu JSON không hợp lệ.',
      },
    });
    return;
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR,
    },
  });
}

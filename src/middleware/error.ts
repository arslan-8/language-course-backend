import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

function fromZod(err: ZodError) {
  const flat = err.flatten();
  return {
    error: 'Validation error',
    details: { fieldErrors: flat.fieldErrors, formErrors: flat.formErrors },
  };
}

function fromPrisma(err: any) {
  // Prisma known errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Common cases
    if (err.code === 'P2002') {
      // Unique constraint
      const target = (err.meta as any)?.target;
      return {
        status: 409,
        body: { error: 'Unique constraint violation', details: { code: err.code, target } },
      };
    }
    if (err.code === 'P2025') {
      // Record not found
      return {
        status: 404,
        body: { error: 'Record not found', details: { code: err.code } },
      };
    }
    // Fallback
    return {
      status: 400,
      body: { error: 'Database error', details: { code: err.code, meta: err.meta } },
    };
  }
  // Prisma validation/initialization
  if (err instanceof Prisma.PrismaClientValidationError) {
    return { status: 400, body: { error: 'Database validation error' } };
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return { status: 503, body: { error: 'Database unavailable' } };
  }
  return null;
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: 'Not Found', path: req.path });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  // Don’t crash; log clearly
  // eslint-disable-next-line no-console
  console.error('[ERROR]', err?.stack || err);

  // Zod
  if (err instanceof ZodError) {
    const payload = fromZod(err);
    return res.status(400).json(payload);
  }

  // Prisma
  const prismaMapped = fromPrisma(err);
  if (prismaMapped) {
    return res.status(prismaMapped.status).json(prismaMapped.body);
  }

  // Custom/AppError-ish (status attached)
  const status = typeof err?.status === 'number' ? err.status : 500;
  const body = {
    error: err?.message || 'Internal Server Error',
    details: err?.details || undefined,
  };
  res.status(status).json(body);
}
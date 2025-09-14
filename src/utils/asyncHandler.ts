import type { NextFunction, Request, Response } from 'express';

export function asyncHandler<
  H extends (req: Request, res: Response, next: NextFunction) => Promise<any>
>(handler: H) {
  return (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(handler(req, res, next)).catch(next);
}
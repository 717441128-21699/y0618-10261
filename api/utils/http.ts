import type { Request, Response, NextFunction } from 'express'

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export function ok<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ success: true, data })
}

export function fail(res: Response, message: string, status = 400): void {
  res.status(status).json({ success: false, error: message })
}

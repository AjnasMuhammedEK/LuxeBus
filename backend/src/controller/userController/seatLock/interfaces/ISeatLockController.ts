import type { Request, Response, NextFunction } from "express";

export interface ISeatLockController {
  lockSeats(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  releaseSeats(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;
}
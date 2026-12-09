
import type { Request, Response, NextFunction } from "express";

export interface IOperatorBookingController {
  getBookings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getBookingDetails(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;
}

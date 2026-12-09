
import type { Request, Response, NextFunction } from "express";

export interface IBookingController {
  createBooking(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getBookingById: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<void>;

  getBookings: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<void>;

  cancelBooking: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<void>;
}

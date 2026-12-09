
import { Request, Response, NextFunction } from "express";

export interface IStaffTripController {
  getAssignedTrips(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getTripById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getTripBookings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getBookingDetails(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  verifyPassenger(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  updateBoardingStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  updateTripStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  completeJourney(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  scanQrToken(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;
}


import type {
  Request,
  Response,
  NextFunction,
} from "express";

export interface IBroadcastController {
  sendBroadcastMessage(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getPassengerBroadcastMessages(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  getTripBroadcastMessages(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void>;
getPassengerTripBroadcastMessages(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void>;
}

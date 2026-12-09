
import type { Request, Response, NextFunction } from "express";

export interface IOperatorNotificationController {
  getNotifications(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  markAsRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  markAllAsRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;
}

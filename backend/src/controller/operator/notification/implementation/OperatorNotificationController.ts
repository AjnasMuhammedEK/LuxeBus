
import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";
import { HttpStatus } from "../../../../constants/httpStatusCodes";
import { createResponse } from "../../../../helper/responseHelper";

import type { INotificationService } from "../../../../services/notification/interfaces/INotificationService";
import type { IOperatorNotificationController } from "../interfaces/IOperatorNotificationController"; 

@injectable()
export class OperatorNotificationController
  implements IOperatorNotificationController
{
  constructor(
    @inject(TYPES.NotificationService)
    private _notificationService: INotificationService,
  ) {}

  getNotifications = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Operator ID not found", null),
        );
        return;
      }

      const notifications =
        await this._notificationService.getOperatorNotifications(operatorId);

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Notifications fetched successfully",
          notifications,
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  markAsRead = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;
      const notificationId = req.params.notificationId;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Operator ID not found", null),
        );
        return;
      }

      if (typeof notificationId !== "string" || !notificationId) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid notification ID", null),
        );
        return;
      }

      const notification = await this._notificationService.markAsRead(
        notificationId,
        operatorId,
      );

      if (!notification) {
        res.status(HttpStatus.NOT_FOUND).json(
          createResponse(false, "Notification not found", null),
        );
        return;
      }

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Notification marked as read",
          notification,
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  markAllAsRead = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Operator ID not found", null),
        );
        return;
      }

      await this._notificationService.markAllAsRead(operatorId);

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "All notifications marked as read",
          null,
        ),
      );
    } catch (error) {
      next(error);
    }
  };
}

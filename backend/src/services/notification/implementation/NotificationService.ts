
import { inject, injectable } from "inversify";
import { Types } from "mongoose";

import { TYPES } from "../../../DI/types";

import type { INotification } from "../../../types/notification";
import type { INotificationRepository } from "../../../repositories/notification/interfaces/INotificationRepository";
import type { INotificationService } from "../interfaces/INotificationService";

import { getIO } from "../../../socket/socket";  
@injectable()
export class NotificationService implements INotificationService {
  constructor(
    @inject(TYPES.NotificationRepository)
    private _notificationRepository: INotificationRepository,
  ) {}

  async createNewBookingNotification(
    operatorId: string,
    bookingId: string,
    bookingReference: string,
    passengerName?: string,
  ): Promise<INotification> {
    if (
      !Types.ObjectId.isValid(operatorId) ||
      !Types.ObjectId.isValid(bookingId)
    ) {
      throw new Error("Invalid operator or booking ID");
    }

    const notification =
      await this._notificationRepository.createNotification({
        operatorId: new Types.ObjectId(operatorId),
        bookingId: new Types.ObjectId(bookingId),
        type: "NEW_BOOKING",
        title: "New booking received",
        message: passengerName
          ? `${passengerName} has booked ticket ${bookingReference}`
          : `A passenger has booked ticket ${bookingReference}`,
        isRead: false,
      });

    try {
      getIO()
        .to(`operator:${operatorId}`)
        .emit("notification:new", notification);
    } catch (error) {
      console.error("Failed to emit operator notification:", error);
    }

    return notification;
  }

  async getOperatorNotifications(
    operatorId: string,
  ): Promise<INotification[]> {
    if (!Types.ObjectId.isValid(operatorId)) {
      throw new Error("Invalid operator ID");
    }

    return this._notificationRepository.getNotificationsByOperator(
      operatorId,
    );
  }

  async markAsRead(
    notificationId: string,
    operatorId: string,
  ): Promise<INotification | null> {
    if (
      !Types.ObjectId.isValid(notificationId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      throw new Error("Invalid notification or operator ID");
    }

    return this._notificationRepository.markNotificationAsRead(
      notificationId,
      operatorId,
    );
  }

  async markAllAsRead(operatorId: string): Promise<void> {
    if (!Types.ObjectId.isValid(operatorId)) {
      throw new Error("Invalid operator ID");
    }

    return this._notificationRepository.markAllNotificationsAsRead(
      operatorId,
    );
  }
}

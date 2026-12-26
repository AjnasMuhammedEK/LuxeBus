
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

  const room = `operator:${operatorId}`;

  try {
    const socketServer = getIO();
    const roomSockets = await socketServer.in(room).fetchSockets();

    console.log("========== OPERATOR NOTIFICATION ==========");
    console.log("Notification ID:", notification._id);
    console.log("Target Operator ID:", operatorId);
    console.log("Target Room:", room);
    console.log("Connected sockets in room:", roomSockets.length);

    roomSockets.forEach((connectedSocket) => {
      console.log("Socket ID:", connectedSocket.id);
      console.log("Socket User:", connectedSocket.data.user);
    });

    socketServer.to(room).emit("notification:new", notification);

    console.log("Notification event emitted successfully");
    console.log("============================================");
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

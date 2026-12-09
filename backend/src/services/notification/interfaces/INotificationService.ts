
import type { INotification } from "../../../types/notification";

export interface INotificationService {
  createNewBookingNotification(
    operatorId: string,
    bookingId: string,
    bookingReference: string,
    passengerName?: string
  ): Promise<INotification>;

  getOperatorNotifications(
    operatorId: string
  ): Promise<INotification[]>;

  markAsRead(
    notificationId: string,
    operatorId: string
  ): Promise<INotification | null>;

  markAllAsRead(
    operatorId: string
  ): Promise<void>;
}


import type { INotification } from "../../../types/notification";

export interface INotificationRepository {
  createNotification(
    data: Partial<INotification>
  ): Promise<INotification>;

  getNotificationsByOperator(
    operatorId: string
  ): Promise<INotification[]>;

  markNotificationAsRead(
    notificationId: string,
    operatorId: string
  ): Promise<INotification | null>;

  markAllNotificationsAsRead(
    operatorId: string
  ): Promise<void>;
}

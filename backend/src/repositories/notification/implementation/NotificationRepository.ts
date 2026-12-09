
import { injectable } from "inversify";
import { Types } from "mongoose";

import { Notification } from "../../../models/Notification";
import type { INotification } from "../../../types/notification";

import { BaseRepositary } from "../../BaseRepository";
import type { INotificationRepository } from "../interfaces/INotificationRepository";

const isDuplicateKeyError = (
  error: unknown
): error is { code: number } => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
};

@injectable()
export class NotificationRepository
  extends BaseRepositary<INotification>
  implements INotificationRepository
{
  constructor() {
    super(Notification);
  }

  async createNotification(
    data: Partial<INotification>
  ): Promise<INotification> {
    try {
      return await this.create(data);
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        const existing = await this.findOne({
          operatorId: data.operatorId,
          bookingId: data.bookingId,
          type: data.type,
        });

        if (existing) {
          return existing;
        }
      }

      throw error;
    }
  }

  async getNotificationsByOperator(
    operatorId: string
  ): Promise<INotification[]> {
    const notifications = await this.findAll({
      operatorId: new Types.ObjectId(operatorId),
    });

    return notifications.sort(
      (a, b) =>
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime()
    );
  }

  async markNotificationAsRead(
    notificationId: string,
    operatorId: string
  ): Promise<INotification | null> {
    return this.updateOne(
      {
        _id: new Types.ObjectId(notificationId),
        operatorId: new Types.ObjectId(operatorId),
      },
      {
        $set: { isRead: true },
      }
    );
  }

  async markAllNotificationsAsRead(
    operatorId: string
  ): Promise<void> {
    await Notification.updateMany(
      {
        operatorId: new Types.ObjectId(operatorId),
        isRead: false,
      },
      {
        $set: { isRead: true },
      }
    );
  }
}

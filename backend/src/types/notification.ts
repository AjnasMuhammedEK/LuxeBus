
import type { Types } from "mongoose";

export type NotificationType = "NEW_BOOKING";

export interface INotification {
  _id?: Types.ObjectId;

  operatorId: Types.ObjectId;
  bookingId: Types.ObjectId;

  type: NotificationType;
  title: string;
  message: string;

  isRead: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

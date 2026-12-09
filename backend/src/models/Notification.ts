
import mongoose, { Schema } from "mongoose";
import type { INotification } from "../types/notification"; 

const notificationSchema = new Schema<INotification>(
  {
    operatorId: {
      type: Schema.Types.ObjectId,
      ref: "Operator",
      required: true,
      index: true,
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },

    type: {
      type: String,
      enum: ["NEW_BOOKING"],
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    message: {
      type: String,
      required: true,
    },

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ operatorId: 1, createdAt: -1 });

notificationSchema.index(
  { operatorId: 1, bookingId: 1, type: 1 },
  { unique: true }
);

export const Notification = mongoose.model<INotification>(
  "Notification",
  notificationSchema
);

import mongoose, { Schema, HydratedDocument } from "mongoose";
import { IBroadcastMessage } from "../types/broadcastMessage";

const broadcastMessageSchema = new Schema<IBroadcastMessage>(
  {
    operatorId: {
      type: Schema.Types.ObjectId,
      ref: "Operator",
      required: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    recipientIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "GENERAL",
        "DELAY",
        "CANCELLATION",
        "BOARDING",
        "OTHER",
      ],
      default: "GENERAL",
    },
  },
  {
    timestamps: true,
  },
);

broadcastMessageSchema.index({ recipientIds: 1, createdAt: -1 });
broadcastMessageSchema.index({ operatorId: 1, tripId: 1, createdAt: -1 });

export const BroadcastMessage = mongoose.model<IBroadcastMessage>(
  "BroadcastMessage",
  broadcastMessageSchema,
);

export type BroadcastMessageDocument =
  HydratedDocument<IBroadcastMessage>;
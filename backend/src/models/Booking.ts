import mongoose, { Schema, HydratedDocument } from "mongoose";

import type { IBooking } from "../types/booking";

const bookingSchema = new Schema<IBooking>(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
    },

    passengerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    operatorId: {
      type: Schema.Types.ObjectId,
      ref: "Operator",
      required: true,
    },

    seats: [
      {
        seatId: { type: String, required: true },
        seatNumber: { type: String, required: true },
        type: {
          type: String,
          enum: ["SLEEPER", "SEMI_SLEEPER", "SEATER"],
          required: true,
        },
        fare: { type: Number, required: true },
      },
    ],

    boardingPoint: {
      name: {
        type: String,
        required: true,
      },
      address: {
        type: String,
        required: true,
      },
      placeId: {
        type: String,
        required: true,
      },
    },

    droppingPoint: {
      name: {
        type: String,
        required: true,
      },
      address: {
        type: String,
        required: true,
      },
      placeId: {
        type: String,
        required: true,
      },
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    bookingStatus: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "CONFIRMED",
        "CANCELLATION_PENDING",
        "PAYMENT_FAILED",
        "EXPIRED",
        "CANCELLED",
      ],
      default: "PENDING_PAYMENT",
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED", "REFUNDED"],
      default: "PENDING",
    },

    payment: {
      gateway: {
        type: String,
        enum: ["RAZORPAY"],
        default: "RAZORPAY",
      },
      razorpayOrderId: { type: String, default: null },
      razorpayPaymentId: { type: String, default: null },
      paidAt: { type: Date, default: null },
    },

    refund: {
      razorpayRefundId: {
        type: String,
        default: null,
      },
      status: {
        type: String,
        enum: [
          "NONE",
          "INITIATING",
          "PENDING",
          "PROCESSED",
          "FAILED",
          "UNKNOWN",
        ],
        default: "NONE",
      },
      amount: {
        type: Number,
        default: 0,
      },
      initiatedAt: {
        type: Date,
        default: null,
      },
      processedAt: {
        type: Date,
        default: null,
      },
      failureReason: {
        type: String,
        default: null,
      },
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    ticketStatus: {
      type: String,
      enum: ["PENDING", "VALID", "BOARDED", "CANCELLED"],
      default: "PENDING",
    },

    ticketQrToken: {
      type: String,
      default: undefined,
      select: false,
    },

    checkedInBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      default: null,
    },

    checkedInAt: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    confirmedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

bookingSchema.index(
  { ticketQrToken: 1 },
  {
    unique: true,
    partialFilterExpression: {
      ticketQrToken: { $type: "string" },
    },
  },
);

export const Booking = mongoose.model<IBooking>("Booking", bookingSchema);

export type BookingDocument = HydratedDocument<IBooking>;

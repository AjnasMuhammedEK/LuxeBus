
import mongoose, { Schema, HydratedDocument } from "mongoose";

import type { ITripSchedule } from "../types/tripSchedule";

const tripScheduleSchema = new Schema<ITripSchedule>(
  {
    operatorId: {
      type: Schema.Types.ObjectId,
      ref: "Operator",
      required: true,
    },

    routeId: {
      type: Schema.Types.ObjectId,
      ref: "Route",
      required: true,
    },

    busId: {
      type: Schema.Types.ObjectId,
      ref: "Bus",
      required: true,
    },

    driverId: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },

    conductorId: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },

    departureTime: {
      type: String,
      required: true,
    },

    tripDates: {
      type: [String],
      required: true,
      validate: {
        validator: (dates: string[]) =>
          Array.isArray(dates) && dates.length > 0,
        message: "At least one trip date is required",
      },
    },

    ticketPrice: {
      type: Number,
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

tripScheduleSchema.index({
  operatorId: 1,
  isDeleted: 1,
});

export const TripSchedule = mongoose.model<ITripSchedule>(
  "TripSchedule",
  tripScheduleSchema,
);

export type TripScheduleDocument = HydratedDocument<ITripSchedule>;

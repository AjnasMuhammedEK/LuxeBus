
import { injectable } from "inversify";
import { Types, type QueryFilter } from "mongoose";

import { Trip } from "../../../models/Trip";

import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  TripStatus,
} from "../../../types/trip";

import type { ITripRepository } from "../interfaces/ITripRepository";
import { BaseRepositary } from "../../BaseRepository";

@injectable()
export class TripRepository
  extends BaseRepositary<ITrip>
  implements ITripRepository
{
  constructor() {
    super(Trip);
  }

  async createTrip(data: ITrip): Promise<ITrip> {
    const trip = await Trip.create(data);
    return trip.toObject() as ITrip;
  }

  async findConflictingTrip(
    operatorId: Types.ObjectId,
    busId: Types.ObjectId,
    driverId: Types.ObjectId,
    conductorId: Types.ObjectId,
    departureAt: Date,
    arrivalAt: Date,
    excludeTripId?: string,
  ): Promise<ITrip | null> {
    const filter: QueryFilter<ITrip> = {
      operatorId,
      status: { $ne: "CANCELLED" },
      departureAt: { $lt: arrivalAt },
      arrivalAt: { $gt: departureAt },
      $or: [{ busId }, { driverId }, { conductorId }],
    };

    if (excludeTripId && Types.ObjectId.isValid(excludeTripId)) {
      filter._id = { $ne: new Types.ObjectId(excludeTripId) };
    }

    return Trip.findOne(filter).lean<ITrip>().exec();
  }

  async findTripByScheduleAndDate(
    scheduleId: Types.ObjectId,
    tripDate: string,
  ): Promise<ITrip | null> {
    return Trip.findOne({
      tripScheduleId: scheduleId,
      tripDate,
    })
      .lean<ITrip>()
      .exec();
  }

  async getTripsByOperator(
    operatorId: Types.ObjectId,
    query: ITripListQuery,
  ): Promise<ITripListResponse> {
    const {
      page,
      limit,
      search,
      startDate,
      endDate,
      routeId,
      busId,
      status,
    } = query;

    const filter: QueryFilter<ITrip> = {
      operatorId,
    };

    if (startDate || endDate) {
      const dateFilter: Record<string, string> = {};

      if (startDate) dateFilter.$gte = startDate;
      if (endDate) dateFilter.$lte = endDate;

      filter.tripDate = dateFilter;
    }

    if (routeId && Types.ObjectId.isValid(routeId)) {
      filter.routeId = new Types.ObjectId(routeId);
    }

    if (busId && Types.ObjectId.isValid(busId)) {
      filter.busId = new Types.ObjectId(busId);
    }

    if (status) {
      filter.status = status;
    }

    if (search?.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      filter.$or = [
        { "routeSnapshot.routeName": searchRegex },
        { "routeSnapshot.origin.name": searchRegex },
        { "routeSnapshot.destination.name": searchRegex },
        { "busSnapshot.registrationNumber": searchRegex },
        { "driverSnapshot.fullName": searchRegex },
        { "conductorSnapshot.fullName": searchRegex },
      ];
    }

    const skip = (page - 1) * limit;

    const [trips, total] = await Promise.all([
      Trip.find(filter)
        .sort({ departureAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean<ITrip[]>()
        .exec(),

      Trip.countDocuments(filter),
    ]);

    return {
      trips,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findTripById(
    tripId: string,
    operatorId: Types.ObjectId,
  ): Promise<ITrip | null> {
    if (!Types.ObjectId.isValid(tripId)) {
      return null;
    }

    return Trip.findOne({
      _id: new Types.ObjectId(tripId),
      operatorId,
    })
      .lean<ITrip>()
      .exec();
  }

  async updateTripStatus(
    tripId: string,
    operatorId: Types.ObjectId,
    status: TripStatus,
  ): Promise<ITrip | null> {
    if (!Types.ObjectId.isValid(tripId)) {
      return null;
    }

    return Trip.findOneAndUpdate(
      {
        _id: new Types.ObjectId(tripId),
        operatorId,
      },
      { $set: { status } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    )
      .lean<ITrip>()
      .exec();
  }

  async updateTrip(
    tripId: string,
    operatorId: Types.ObjectId,
    data: Partial<ITrip>,
  ): Promise<ITrip | null> {
    if (!Types.ObjectId.isValid(tripId)) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(tripId),
          operatorId,
        },
        {
          $set: data,
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<ITrip>()
      .exec();
  }

  async updateSeatsAfterPayment(
    tripId: string,
    seatIds: string[],
    bookingId: Types.ObjectId,
  ): Promise<ITrip | null> {
    if (
      !Types.ObjectId.isValid(tripId) ||
      !seatIds.length ||
      new Set(seatIds).size !== seatIds.length
    ) {
      return null;
    }

    const validSeatStatuses = ["AVAILABLE", "LOCKED"];

    return Trip.findOneAndUpdate(
      {
        _id: new Types.ObjectId(tripId),
        status: "SCHEDULED",
        departureAt: { $gt: new Date() },
        seats: {
          $all: seatIds.map((seatId) => ({
            $elemMatch: {
              seatId,
              $or: [
                { status: { $in: validSeatStatuses } },
                {
                  status: "BOOKED",
                  bookingId,
                },
              ],
            },
          })),
        },
      },
      {
        $set: {
          "seats.$[seat].status": "BOOKED",
          "seats.$[seat].bookingId": bookingId,
          "seats.$[seat].lockedUntil": null,
        },
      },
      {
        arrayFilters: [
          {
            "seat.seatId": { $in: seatIds },
            "seat.status": { $in: ["AVAILABLE", "LOCKED"] },
          },
        ],
        returnDocument: "after",
        runValidators: true,
      },
    )
      .lean<ITrip>()
      .exec();
  }

   async releaseSeatsAfterCancellation(
    tripId: string,
    seatIds: string[],
    bookingId: Types.ObjectId,
  ): Promise<ITrip | null> {
    if (
      !Types.ObjectId.isValid(tripId) ||
      !seatIds.length ||
      new Set(seatIds).size !== seatIds.length
    ) {
      return null;
    }

    return Trip.findOneAndUpdate(
      {
        _id: new Types.ObjectId(tripId),
        seats: {
          $all: seatIds.map((seatId) => ({
            $elemMatch: {
              seatId,
              status: "BOOKED",
              bookingId,
            },
          })),
        },
      },
      {
        $set: {
          "seats.$[seat].status": "AVAILABLE",
          "seats.$[seat].bookingId": null,
          "seats.$[seat].lockedUntil": null,
        },
      },
      {
        arrayFilters: [
          {
            "seat.seatId": { $in: seatIds },
            "seat.status": "BOOKED",
            "seat.bookingId": bookingId,
          },
        ],
        new: true,
        runValidators: true,
      },
    )
      .lean<ITrip>()
      .exec();
  }

  async getTripsByStaff(
    staffId: Types.ObjectId,
    operatorId: Types.ObjectId,
    query: ITripListQuery,
  ): Promise<ITripListResponse> {
    const {
      page,
      limit,
      search,
      startDate,
      endDate,
      routeId,
      busId,
      status,
    } = query;

    const filter: QueryFilter<ITrip> = {
      operatorId,
      $and: [
        {
          $or: [{ driverId: staffId }, { conductorId: staffId }],
        },
      ],
    };

    if (startDate || endDate) {
      const dateFilter: Record<string, string> = {};

      if (startDate) dateFilter.$gte = startDate;
      if (endDate) dateFilter.$lte = endDate;

      filter.tripDate = dateFilter;
    }

    if (routeId && Types.ObjectId.isValid(routeId)) {
      filter.routeId = new Types.ObjectId(routeId);
    }

    if (busId && Types.ObjectId.isValid(busId)) {
      filter.busId = new Types.ObjectId(busId);
    }

    if (status) {
      filter.status = status;
    }

    if (search?.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      filter.$and?.push({
        $or: [
          { "routeSnapshot.routeName": searchRegex },
          { "routeSnapshot.origin.name": searchRegex },
          { "routeSnapshot.destination.name": searchRegex },
          { "busSnapshot.registrationNumber": searchRegex },
        ],
      });
    }

    const skip = (page - 1) * limit;

    const [trips, total] = await Promise.all([
      Trip.find(filter)
        .sort({ departureAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean<ITrip[]>()
        .exec(),

      Trip.countDocuments(filter),
    ]);

    return {
      trips,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findTripByIdForStaff(
    tripId: string,
    staffId: Types.ObjectId,
    operatorId: Types.ObjectId,
  ): Promise<ITrip | null> {
    if (!Types.ObjectId.isValid(tripId)) {
      return null;
    }

    return Trip.findOne({
      _id: new Types.ObjectId(tripId),
      operatorId,
      $or: [{ driverId: staffId }, { conductorId: staffId }],
    })
      .lean<ITrip>()
      .exec();
  }

  async updateTripStatusByStaff(
    tripId: string,
    staffId: Types.ObjectId,
    operatorId: Types.ObjectId,
    status: TripStatus,
  ): Promise<ITrip | null> {
    if (!Types.ObjectId.isValid(tripId)) {
      return null;
    }

    return Trip.findOneAndUpdate(
      {
        _id: new Types.ObjectId(tripId),
        operatorId,
        $or: [{ driverId: staffId }, { conductorId: staffId }],
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      },
    )
      .lean<ITrip>()
      .exec();
  }
}

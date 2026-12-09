
import { inject, injectable } from "inversify";
import { TYPES } from "../../../../DI/types";
import redisclient from "../../../../config/redis";
import { getIO } from "../../../../socket/socket";

import type { ITrip } from "../../../../types/trip";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";

import type { IPassengerTripRepository } from "../../../../repositories/passengerTrip/interfaces/IPassengerTripRepository";

import type {
  ISeatLockResult,
  ISeatLockService,
} from "../interfaces/ISeatLockService";

const LOCK_DURATION = 300;
const MAX_SEATS = 6;

const LOCK_SEATS_SCRIPT = `
  for i = 1, #KEYS do
    local owner = redis.call("GET", KEYS[i])

    if owner and owner ~= ARGV[1] then
      return 0
    end
  end

  for i = 1, #KEYS do
    redis.call("SET", KEYS[i], ARGV[1], "EX", ARGV[2])
  end

  return 1
`;

const RELEASE_SEATS_SCRIPT = `
  local released = {}

  for i = 1, #KEYS do
    local owner = redis.call("GET", KEYS[i])

    if owner == ARGV[1] then
      redis.call("DEL", KEYS[i])
      table.insert(released, ARGV[i + 1])
    end
  end

  return released
`;

@injectable()
export class SeatLockService implements ISeatLockService {
  constructor(
    @inject(TYPES.PassengerTripRepository)
    private _passengerTripRepository: IPassengerTripRepository,

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,
  ) {}

  private getLockKey(
    tripId: string,
    seatId: string,
  ): string {
    return `seatLock:${tripId}:${seatId}`;
  }

  async lockSeats(
    tripId: string,
    userId: string,
    seatIds: string[],
  ): Promise<ISeatLockResult> {
    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return {
        success: false,
        message: "Please select at least one seat",
        statusCode: 400,
      };
    }

    if (
      seatIds.some(
        (seatId) =>
          typeof seatId !== "string" || !seatId.trim(),
      )
    ) {
      return {
        success: false,
        message: "Invalid seat selection",
        statusCode: 400,
      };
    }

    const uniqueSeatIds = [...new Set(seatIds)];

    if (uniqueSeatIds.length !== seatIds.length) {
      return {
        success: false,
        message: "Duplicate seats are not allowed",
        statusCode: 400,
      };
    }

    if (uniqueSeatIds.length > MAX_SEATS) {
      return {
        success: false,
        message: `You can select a maximum of ${MAX_SEATS} seats`,
        statusCode: 400,
      };
    }

    const trip: ITrip | null =
      await this._passengerTripRepository.findTripById(tripId);

    if (!trip) {
      return {
        success: false,
        message: "Trip not found",
        statusCode: 404,
      };
    }

    if (trip.status !== "SCHEDULED") {
      return {
        success: false,
        message: "This trip is not available for booking",
        statusCode: 400,
      };
    }

    if (new Date(trip.departureAt).getTime() <= Date.now()) {
      return {
        success: false,
        message: "This trip has already departed",
        statusCode: 400,
      };
    }

    const requestedSeats = trip.seats.filter((seat) =>
      uniqueSeatIds.includes(seat.seatId),
    );

    if (requestedSeats.length !== uniqueSeatIds.length) {
      return {
        success: false,
        message: "One or more selected seats are invalid",
        statusCode: 400,
      };
    }

    const unavailableSeats = requestedSeats.filter(
      (seat) => seat.status === "BOOKED",
    );

    if (unavailableSeats.length > 0) {
      return {
        success: false,
        message: `Seat ${unavailableSeats[0].seatNumber} is already booked`,
        statusCode: 409,
      };
    }
 
    const activeBookings =
      await this._bookingRepository.findActivePendingBookings(
        tripId,
        uniqueSeatIds,
      );

    if (activeBookings.length > 0) {
      const reservedSeatIds = new Set(
        activeBookings.flatMap((booking) =>
          booking.seats.map((seat) => seat.seatId),
        ),
      );

      const reservedSeat = requestedSeats.find((seat) =>
        reservedSeatIds.has(seat.seatId),
      );

      if (reservedSeat) {
        return {
          success: false,
          message: `Seat ${reservedSeat.seatNumber} is reserved by another booking`,
          statusCode: 409,
        };
      }
    }

    const keys = uniqueSeatIds.map((seatId) =>
      this.getLockKey(tripId, seatId),
    );

    const result = await redisclient.eval(LOCK_SEATS_SCRIPT, {
      keys,
      arguments: [userId, String(LOCK_DURATION)],
    });

    if (Number(result) !== 1) {
      return {
        success: false,
        message: "One or more seats are already selected by another passenger",
        statusCode: 409,
      };
    }

    getIO().to(`trip:${tripId}`).emit("seat:locked", {
      tripId,
      seatIds: uniqueSeatIds,
      expiresIn: LOCK_DURATION,
    });

    return {
      success: true,
      message: "Seats locked successfully",
      statusCode: 200,
      lockedSeatIds: uniqueSeatIds,
      expiresIn: LOCK_DURATION,
    };
  }

  async releaseSeats(
    tripId: string,
    userId: string,
    seatIds: string[],
  ): Promise<ISeatLockResult> {
    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return {
        success: false,
        message: "Please provide seats to release",
        statusCode: 400,
      };
    }

    if (
      seatIds.some(
        (seatId) =>
          typeof seatId !== "string" || !seatId.trim(),
      )
    ) {
      return {
        success: false,
        message: "Invalid seat ID",
        statusCode: 400,
      };
    }

    const uniqueSeatIds = [...new Set(seatIds)];

    const keys = uniqueSeatIds.map((seatId) =>
      this.getLockKey(tripId, seatId),
    );

    const result = await redisclient.eval(RELEASE_SEATS_SCRIPT, {
      keys,
      arguments: [userId, ...uniqueSeatIds],
    });

    const releasedSeatIds = Array.isArray(result)
      ? result.map((seatId) => String(seatId))
      : [];

    if (releasedSeatIds.length > 0) {
      getIO().to(`trip:${tripId}`).emit("seat:unlocked", {
        tripId,
        seatIds: releasedSeatIds,
      });
    }

    return {
      success: true,
      message: "Seat locks released successfully",
      statusCode: 200,
      lockedSeatIds: releasedSeatIds,
    };
  }

  async verifySeatLocks(
  tripId: string,
  userId: string,
  seatIds: string[],
): Promise<boolean> {
  if (!seatIds.length) {
    return false;
  }

  const keys = seatIds.map((seatId) =>
    this.getLockKey(tripId, seatId),
  );

  const results = await Promise.all(
    keys.map((key) => redisclient.get(key)),
  );

  return results.every((owner) => owner === userId);
}
}

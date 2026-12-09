
import { inject, injectable } from "inversify";
import { TYPES } from "../../../../DI/types";
import redisclient from "../../../../config/redis";

import type { ITrip } from "../../../../types/trip";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";

import type {
  IPassengerTripRepository,
  IPassengerTripSearchQuery,
} from "../../../../repositories/passengerTrip/interfaces/IPassengerTripRepository";

import type { IPassengerTripService } from "../interfaces/IPassengerTripService";

@injectable()
export class PassengerTripService implements IPassengerTripService {
  constructor(
    @inject(TYPES.PassengerTripRepository)
    private _passengerTripRepository: IPassengerTripRepository,

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,
  ) {}

  async getUpcomingTrips(): Promise<ITrip[]> {
    return this._passengerTripRepository.getUpcomingTrips();
  }

  async searchTrips(
    query: IPassengerTripSearchQuery,
  ): Promise<ITrip[]> {
    return this._passengerTripRepository.searchTrips(query);
  }

  async getTripById(tripId: string): Promise<ITrip | null> {
    const trip = await this._passengerTripRepository.findTripById(tripId);

    if (!trip) {
      return null;
    }

    const seatIds = trip.seats.map((seat) => seat.seatId);

    const lockKeys = seatIds.map(
      (seatId) => `seatLock:${tripId}:${seatId}`,
    );

    const [lockOwners, activeBookings] = await Promise.all([
      lockKeys.length
        ? redisclient.mGet(lockKeys)
        : Promise.resolve([]),

      this._bookingRepository.findActivePendingBookings(
        tripId,
        seatIds,
      ),
    ]);

    const pendingSeatIds = new Set(
      activeBookings.flatMap((booking) =>
        booking.seats.map((seat) => seat.seatId),
      ),
    );

    const updatedSeats = trip.seats.map((seat, index) => {
      // Confirmed seats are permanently unavailable.
      if (seat.status === "BOOKED") {
        return seat;
      }

      // Active pending bookings also reserve seats.
      if (pendingSeatIds.has(seat.seatId)) {
        return {
          ...seat,
          status: "LOCKED" as const,
        };
      }

      // Otherwise check the temporary Redis lock.
      return {
        ...seat,
        status: lockOwners[index]
          ? ("LOCKED" as const)
          : ("AVAILABLE" as const),
      };
    });

    return {
      ...trip,
      seats: updatedSeats,
    };
  }
}

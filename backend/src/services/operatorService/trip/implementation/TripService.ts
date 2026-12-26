import { inject, injectable } from "inversify";
import { Types } from "mongoose";

import { TYPES } from "../../../../DI/types";

import type { ITripRepository } from "../../../../repositories/trip/interfaces/ITripRepository";
import type { IBusRepository } from "../../../../repositories/Operator/bus/interfaces/IBusRepository";
import type { IStaffRepository } from "../../../../repositories/syaffRepository/interface/IStaffRepository";

import type { ITripService } from "../interfaces/ITripService";

import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  TripStatus,
  IUpdateTripDTO,
} from "../../../../types/trip";
import { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";
import { IBooking } from "../../../../types/booking";

@injectable()
export class TripService implements ITripService {
  constructor(
    @inject(TYPES.TripRepository)
    private _tripRepository: ITripRepository,

    @inject(TYPES.BusRepository)
    private _busRepository: IBusRepository,

    @inject(TYPES.StaffRepository)
    private _staffRepository: IStaffRepository,

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,
  ) {}

  async getTrips(
    operatorId: string,
    query: ITripListQuery,
  ): Promise<ITripListResponse> {
    this.validateObjectId(operatorId, "Invalid operator ID");

    const page = Math.max(1, Math.floor(query.page || 1));
    const limit = Math.min(100, Math.max(1, Math.floor(query.limit || 10)));

    this.validateDateRange(query.startDate, query.endDate);

    if (query.routeId && !Types.ObjectId.isValid(query.routeId)) {
      throw new Error("Invalid route ID");
    }

    if (query.busId && !Types.ObjectId.isValid(query.busId)) {
      throw new Error("Invalid bus ID");
    }

    if (
      query.status &&
      !["SCHEDULED", "STARTED", "COMPLETED", "CANCELLED"].includes(query.status)
    ) {
      throw new Error("Invalid trip status");
    }

    return this._tripRepository.getTripsByOperator(
      new Types.ObjectId(operatorId),
      {
        ...query,
        page,
        limit,
      },
    );
  }

  async getTripById(tripId: string, operatorId: string): Promise<ITrip> {
    this.validateObjectId(tripId, "Invalid trip ID");
    this.validateObjectId(operatorId, "Invalid operator ID");

    const trip = await this._tripRepository.findTripById(
      tripId,
      new Types.ObjectId(operatorId),
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    return trip;
  }

  async updateTripStatus(
    tripId: string,
    operatorId: string,
    status: TripStatus,
  ): Promise<ITrip> {
    this.validateObjectId(tripId, "Invalid trip ID");
    this.validateObjectId(operatorId, "Invalid operator ID");

    const allowedStatuses: TripStatus[] = [
      "SCHEDULED",
      "STARTED",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(status)) {
      throw new Error("Invalid trip status");
    }

    const trip = await this._tripRepository.findTripById(
      tripId,
      new Types.ObjectId(operatorId),
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    if (trip.status === "COMPLETED" || trip.status === "CANCELLED") {
      throw new Error("Completed or cancelled trips cannot be updated");
    }

    const updatedTrip = await this._tripRepository.updateTripStatus(
      tripId,
      new Types.ObjectId(operatorId),
      status,
    );

    if (!updatedTrip) {
      throw new Error("Unable to update trip status");
    }

    return updatedTrip;
  }

  async updateTrip(
    tripId: string,
    operatorId: string,
    data: IUpdateTripDTO,
  ): Promise<ITrip> {
    this.validateObjectId(tripId, "Invalid trip ID");
    this.validateObjectId(operatorId, "Invalid operator ID");

    if (!Types.ObjectId.isValid(data.busId)) {
      throw new Error("Invalid bus ID");
    }

    if (!Types.ObjectId.isValid(data.driverId)) {
      throw new Error("Invalid driver ID");
    }

    if (!Types.ObjectId.isValid(data.conductorId)) {
      throw new Error("Invalid conductor ID");
    }

    if (data.driverId === data.conductorId) {
      throw new Error("Driver and conductor cannot be the same");
    }

    if (!data.departureTime || !/^\d{2}:\d{2}$/.test(data.departureTime)) {
      throw new Error("Invalid departure time");
    }

    if (!data.arrivalTime || !/^\d{2}:\d{2}$/.test(data.arrivalTime)) {
      throw new Error("Invalid arrival time");
    }

    if (!Number.isFinite(data.ticketPrice) || data.ticketPrice <= 0) {
      throw new Error("Ticket price must be greater than zero");
    }

    const operatorObjectId = new Types.ObjectId(operatorId);

    const existingTrip = await this._tripRepository.findTripById(
      tripId,
      operatorObjectId,
    );

    if (!existingTrip) {
      throw new Error("Trip not found");
    }

    if (existingTrip.status !== "SCHEDULED") {
      throw new Error("Only scheduled trips can be edited");
    }

    const bus = await this._busRepository.findAvailableBusById(
      data.busId,
      operatorId,
    );

    if (!bus) {
      throw new Error("Bus not found or not available");
    }

    const driver = await this._staffRepository.findStaffByIdAndOperator(
      data.driverId,
      operatorObjectId,
    );

    if (!driver) {
      throw new Error("Driver not found");
    }

    const conductor = await this._staffRepository.findStaffByIdAndOperator(
      data.conductorId,
      operatorObjectId,
    );

    if (!conductor) {
      throw new Error("Conductor not found");
    }

    if (driver.role !== "driver") {
      throw new Error("Selected staff member is not a driver");
    }

    if (conductor.role !== "conductor") {
      throw new Error("Selected staff member is not a conductor");
    }

    if (driver.isBlocked || conductor.isBlocked) {
      throw new Error("Blocked staff cannot be assigned");
    }

    if (!bus.seatLayoutSnapshot?.seats?.length) {
      throw new Error("Bus seat layout not found");
    }

    const departureAt = new Date(
      `${existingTrip.tripDate}T${data.departureTime}:00+05:30`,
    );

    const arrivalAt = new Date(
      `${existingTrip.tripDate}T${data.arrivalTime}:00+05:30`,
    );

    if (arrivalAt <= departureAt) {
      arrivalAt.setDate(arrivalAt.getDate() + 1);
    }

    const conflictingTrip = await this._tripRepository.findConflictingTrip(
      operatorObjectId,
      new Types.ObjectId(data.busId),
      new Types.ObjectId(data.driverId),
      new Types.ObjectId(data.conductorId),
      departureAt,
      arrivalAt,
      tripId,
    );

    if (conflictingTrip) {
      throw new Error("Bus or staff already assigned to another trip");
    }

    let seats = existingTrip.seats;

    if (existingTrip.busId.toString() !== data.busId) {
      const hasBookedOrLockedSeats = existingTrip.seats.some(
        (seat) => seat.status === "BOOKED" || seat.status === "LOCKED",
      );

      if (hasBookedOrLockedSeats) {
        throw new Error("Cannot change bus because seats are booked or locked");
      }

      seats = bus.seatLayoutSnapshot.seats.map((seat) => ({
        ...seat,
        status: "AVAILABLE" as const,
        lockedUntil: null,
        bookingId: null,
      }));
    }

    const updatedData: Partial<ITrip> = {
      busId: new Types.ObjectId(data.busId),
      driverId: new Types.ObjectId(data.driverId),
      conductorId: new Types.ObjectId(data.conductorId),

      departureTime: data.departureTime,
      departureAt,
      arrivalAt,

      ticketPrice: data.ticketPrice,

      busSnapshot: {
        manufacturer: bus.manufacturer,
        model: bus.model,
        registrationNumber: bus.registrationNumber,
        busType: bus.busType,
        seatLayoutSnapshot: bus.seatLayoutSnapshot,
      },

      driverSnapshot: {
        fullName: driver.fullName,
        phone: driver.phone,
        role: "driver",
      },

      conductorSnapshot: {
        fullName: conductor.fullName,
        phone: conductor.phone,
        role: "conductor",
      },

      seats,
    };

    const updatedTrip = await this._tripRepository.updateTrip(
      tripId,
      operatorObjectId,
      updatedData,
    );

    if (!updatedTrip) {
      throw new Error("Unable to update trip");
    }

    return updatedTrip;
  }

  private validateObjectId(value: string, message: string): void {
    if (!Types.ObjectId.isValid(value)) {
      throw new Error(message);
    }
  }

  private validateDateRange(startDate?: string, endDate?: string): void {
    const isValidDate = (value: string): boolean => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
      }

      const [year, month, day] = value.split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));

      return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      );
    };

    if (startDate && !isValidDate(startDate)) {
      throw new Error("Invalid start date");
    }

    if (endDate && !isValidDate(endDate)) {
      throw new Error("Invalid end date");
    }

    if (startDate && endDate && startDate > endDate) {
      throw new Error("Start date cannot be after end date");
    }
  }
  async getTripBookings(
    tripId: string,
    operatorId: string,
  ): Promise<IBooking[]> {
    this.validateObjectId(tripId, "Invalid trip ID");
    this.validateObjectId(operatorId, "Invalid operator ID");

    const trip = await this._tripRepository.findTripById(
      tripId,
      new Types.ObjectId(operatorId),
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    return this._bookingRepository.findBookingsByTripForStaff(
      tripId,
      operatorId,
    );
  }
}

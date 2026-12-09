
import { inject, injectable } from "inversify";
import { Types } from "mongoose";

import { TYPES } from "../../../DI/types";

import type { IStaffRepository } from "../../../repositories/syaffRepository/interface/IStaffRepository";
import type { ITripRepository } from "../../../repositories/trip/interfaces/ITripRepository";
import type { IBookingRepository } from "../../../repositories/booking/interfaces/IBookingRepository";

import type { IStaffTripService } from "../interfaces/IStaffTripService";

import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  TripStatus,
} from "../../../types/trip";

import type { IBooking } from "../../../types/booking";

@injectable()
export class StaffTripService implements IStaffTripService {
  constructor(
    @inject(TYPES.StaffRepository)
    private _staffRepository: IStaffRepository,

    @inject(TYPES.TripRepository)
    private _tripRepository: ITripRepository,

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,
  ) {}

  async getAssignedTrips(
    staffId: string,
    query: ITripListQuery,
  ): Promise<ITripListResponse> {
    const staff = await this.getActiveStaff(staffId);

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
      !["SCHEDULED", "STARTED", "COMPLETED", "CANCELLED"].includes(
        query.status,
      )
    ) {
      throw new Error("Invalid trip status");
    }

    return this._tripRepository.getTripsByStaff(
      new Types.ObjectId(staffId),
      new Types.ObjectId(staff.operatorId.toString()),
      {
        ...query,
        page,
        limit,
      },
    );
  }

  async getTripById(
    tripId: string,
    staffId: string,
  ): Promise<ITrip> {
    const staff = await this.getActiveStaff(staffId);

    this.validateObjectId(tripId, "Invalid trip ID");

    const trip = await this._tripRepository.findTripByIdForStaff(
      tripId,
      new Types.ObjectId(staffId),
      new Types.ObjectId(staff.operatorId.toString()),
    );

    if (!trip) {
      throw new Error("Trip not found or you are not assigned to this trip");
    }

    return trip;
  }

  async getTripBookings(
    tripId: string,
    staffId: string,
  ): Promise<IBooking[]> {
    const trip = await this.getTripById(tripId, staffId);

    return this._bookingRepository.findBookingsByTripForStaff(
      trip._id!.toString(),
      trip.operatorId.toString(),
    );
  }

  async getBookingDetails(
    bookingId: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking> {
    const trip = await this.getTripById(tripId, staffId);

    this.validateObjectId(bookingId, "Invalid booking ID");

    const booking = await this._bookingRepository.findBookingDetailsForStaff(
      bookingId,
      trip._id!.toString(),
      trip.operatorId.toString(),
    );

    if (!booking) {
      throw new Error("Booking not found");
    }

    return booking;
  }

  async verifyPassenger(
    bookingReference: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking> {
    const trip = await this.getTripById(tripId, staffId);

    if (!bookingReference?.trim()) {
      throw new Error("Booking reference is required");
    }

    if (trip.status === "COMPLETED" || trip.status === "CANCELLED") {
      throw new Error("Passenger verification is not allowed for this trip");
    }

    const booking =
      await this._bookingRepository.findBookingByReferenceForStaff(
        bookingReference.trim(),
        trip._id!.toString(),
        trip.operatorId.toString(),
      );

    if (!booking) {
      throw new Error("Invalid booking reference");
    }

    if (
      booking.bookingStatus !== "CONFIRMED" ||
      booking.paymentStatus !== "SUCCESS" ||
      booking.ticketStatus !== "VALID"
    ) {
      throw new Error("Booking is not valid for boarding");
    }

    return booking;
  }

  async updateBoardingStatus(
    bookingId: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking> {
    const trip = await this.getTripById(tripId, staffId);

    this.validateObjectId(bookingId, "Invalid booking ID");

    if (trip.status === "COMPLETED" || trip.status === "CANCELLED") {
      throw new Error("Boarding is not allowed for this trip");
    }

    const booking =
      await this._bookingRepository.updateBoardingStatusForStaff(
        bookingId,
        trip._id!.toString(),
        trip.operatorId.toString(),
        staffId,
      );

    if (!booking) {
      throw new Error("Booking is invalid or passenger is already boarded");
    }

    return booking;
  }

  async updateTripStatus(
    tripId: string,
    staffId: string,
    status: TripStatus,
  ): Promise<ITrip> {
    const trip = await this.getTripById(tripId, staffId);

    if (status !== "STARTED" && status !== "COMPLETED") {
      throw new Error("Staff can only start or complete a trip");
    }

    if (status === "STARTED" && trip.status !== "SCHEDULED") {
      throw new Error("Only scheduled trips can be started");
    }

    if (status === "COMPLETED" && trip.status !== "STARTED") {
      throw new Error("Only started trips can be completed");
    }

    const updatedTrip =
      await this._tripRepository.updateTripStatusByStaff(
        tripId,
        new Types.ObjectId(staffId),
        new Types.ObjectId(trip.operatorId.toString()),
        status,
      );

    if (!updatedTrip) {
      throw new Error("Unable to update trip status");
    }

    return updatedTrip;
  }

  async completeJourney(
    tripId: string,
    staffId: string,
  ): Promise<ITrip> {
    return this.updateTripStatus(tripId, staffId, "COMPLETED");
  }

  private async getActiveStaff(staffId: string) {
    this.validateObjectId(staffId, "Invalid staff ID");

    const staff = await this._staffRepository.findStaffById(staffId);

    if (!staff) {
      throw new Error("Staff member not found");
    }

    if (staff.isBlocked) {
      throw new Error("Your staff account is blocked");
    }

    return staff;
  }

  private validateObjectId(value: string, message: string): void {
    if (!Types.ObjectId.isValid(value)) {
      throw new Error(message);
    }
  }

  private validateDateRange(
    startDate?: string,
    endDate?: string,
  ): void {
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

  async scanQrToken(
    qrToken: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking> {
    const trip = await this.getTripById(tripId, staffId);

    if (trip.status === "COMPLETED" || trip.status === "CANCELLED") {
      throw new Error("Passenger verification is not allowed for this trip");
    }

    if (!qrToken?.trim()) {
      throw new Error("QR token is required");
    }

    const token = qrToken.trim();

    if (!/^[a-fA-F0-9]{64}$/.test(token)) {
      throw new Error("Invalid QR code");
    }

    const booking =
      await this._bookingRepository.findBookingByQrTokenForStaff(
        token,
        trip._id!.toString(),
        trip.operatorId.toString(),
      );

    if (!booking) {
      throw new Error("Invalid QR code or booking not found");
    }

    if (booking.ticketStatus === "BOARDED") {
      throw new Error("Passenger is already boarded");
    }

    if (
      booking.bookingStatus !== "CONFIRMED" ||
      booking.paymentStatus !== "SUCCESS" ||
      booking.ticketStatus !== "VALID"
    ) {
      throw new Error("Booking is not valid for boarding");
    }

    return booking;
  }
}

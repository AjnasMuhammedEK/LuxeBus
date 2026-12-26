
import { inject, injectable } from "inversify";
import { Types } from "mongoose";
import { randomBytes } from "crypto";

import { TYPES } from "../../../../DI/types";
import redisclient from "../../../../config/redis";

import type { IBooking } from "../../../../types/booking";
import type { ITrip } from "../../../../types/trip";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";
import type { IPassengerTripRepository } from "../../../../repositories/passengerTrip/interfaces/IPassengerTripRepository";
import type { ITripRepository } from "../../../../repositories/trip/interfaces/ITripRepository";

import type { IPaymentService } from "../../payment/interfaces/IPaymentService";

import type {
  IBookingService,
  IBookingServiceResult,
} from "../interfaces/IBookingService";
import { IUserRepository } from "../../../../repositories/userRepository/interface/IUserRepository";

const MAX_SELECTABLE_SEATS = 6;
const MINIMUM_CANCELLATION_HOURS = 24;

@injectable()
export class BookingService implements IBookingService {
  constructor(

    @inject(TYPES.UserRepository)
    private _userRepository: IUserRepository, 

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,

    @inject(TYPES.PassengerTripRepository)
    private _passengerTripRepository: IPassengerTripRepository,

    @inject(TYPES.TripRepository)
    private _tripRepository: ITripRepository,

    @inject(TYPES.PaymentService)
    private _paymentService: IPaymentService,
  ) {}

   
  async createBooking(
    tripId: string,
    passengerId: string,
    seatIds: string[],
    boardingPointPlaceId: string,
    droppingPointPlaceId: string,
  ): Promise<IBookingServiceResult> {
    if (
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(passengerId)
    ) {
      return {
        success: false,
        message: "Invalid trip or passenger ID",
        statusCode: 400,
      };
    }

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return {
        success: false,
        message: "Please select at least one seat",
        statusCode: 400,
      };
    }

    if (seatIds.length > MAX_SELECTABLE_SEATS) {
      return {
        success: false,
        message: `You can book a maximum of ${MAX_SELECTABLE_SEATS} seats`,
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

    if (
      typeof boardingPointPlaceId !== "string" ||
      !boardingPointPlaceId.trim() ||
      typeof droppingPointPlaceId !== "string" ||
      !droppingPointPlaceId.trim()
    ) {
      return {
        success: false,
        message: "Please select valid boarding and dropping points",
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

     const route = trip.routeSnapshot;

    const boardingLocation =
      boardingPointPlaceId === route.origin.placeId
        ? {
            ...route.origin,
            order: 0,
            isBoardingPoint: true,
          }
        : route.stops.find(
            (stop) =>
              stop.placeId === boardingPointPlaceId &&
              stop.isBoardingPoint === true,
          );

    const droppingLocation =
      droppingPointPlaceId === route.destination.placeId
        ? {
            ...route.destination,
            order: route.stops.length + 1,
            isDroppingPoint: true,
          }
        : route.stops.find(
            (stop) =>
              stop.placeId === droppingPointPlaceId &&
              stop.isDroppingPoint === true,
          );

    if (!boardingLocation) {
      return {
        success: false,
        message: "Invalid boarding point selected",
        statusCode: 400,
      };
    }

    if (!droppingLocation) {
      return {
        success: false,
        message: "Invalid dropping point selected",
        statusCode: 400,
      };
    }

    if (boardingLocation.order >= droppingLocation.order) {
      return {
        success: false,
        message: "Boarding point must be before dropping point",
        statusCode: 400,
      };
    }

    const selectedSeats = trip.seats.filter((seat) =>
      uniqueSeatIds.includes(seat.seatId),
    );

    if (selectedSeats.length !== uniqueSeatIds.length) {
      return {
        success: false,
        message: "One or more selected seats are invalid",
        statusCode: 400,
      };
    }

    const bookedSeat = selectedSeats.find(
      (seat) => seat.status === "BOOKED",
    );

    if (bookedSeat) {
      return {
        success: false,
        message: `Seat ${bookedSeat.seatNumber} is already booked`,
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

      const reservedSeat = selectedSeats.find((seat) =>
        reservedSeatIds.has(seat.seatId),
      );

      if (reservedSeat) {
        return {
          success: false,
          message: `Seat ${reservedSeat.seatNumber} is already reserved`,
          statusCode: 409,
        };
      }
    }

    const lockKeys = uniqueSeatIds.map(
      (seatId) => `seatLock:${tripId}:${seatId}`,
    );

    const lockOwners = await redisclient.mGet(lockKeys);

    const invalidLockIndex = lockOwners.findIndex(
      (owner) => owner !== passengerId,
    );

    if (invalidLockIndex !== -1) {
      return {
        success: false,
        message: "Your seat lock has expired or is no longer valid",
        statusCode: 409,
      };
    }

    const lockTTLs = await Promise.all(
      lockKeys.map((key) => redisclient.ttl(key)),
    );

    if (lockTTLs.some((ttl) => ttl <= 0)) {
      return {
        success: false,
        message: "Your seat lock has expired. Please select again",
        statusCode: 409,
      };
    }

    const minimumTTL = Math.min(...lockTTLs);

    const expiresAt = new Date(
      Date.now() + minimumTTL * 1000,
    );

    const bookingSeats = selectedSeats.map((seat) => ({
      seatId: seat.seatId,
      seatNumber: seat.seatNumber,
      type: seat.type,
      fare: trip.ticketPrice,
    }));

    const totalAmount = bookingSeats.reduce(
      (total, seat) => total + seat.fare,
      0,
    );

 

 const bookingData: IBooking = {
  bookingReference: `LB-${randomBytes(6).toString("hex").toUpperCase()}`,

  passengerId: new Types.ObjectId(passengerId),
  tripId: new Types.ObjectId(tripId),
  operatorId: trip.operatorId,

  seats: bookingSeats,

  boardingPoint: {
    name: boardingLocation.name,
    address: boardingLocation.address,
    placeId: boardingLocation.placeId,
  },

  droppingPoint: {
    name: droppingLocation.name,
    address: droppingLocation.address,
    placeId: droppingLocation.placeId,
  },

  totalAmount,
  currency: "INR",

  bookingStatus: "PENDING_PAYMENT",
  paymentStatus: "PENDING",

  cancellationReason: null,

  payment: {
    gateway: "RAZORPAY",
    razorpayOrderId: null,
    razorpayPaymentId: null,
    paidAt: null,
  },

  ticketStatus: "PENDING",
  ticketQrToken: null,
  checkedInBy: null,
  checkedInAt: null,

  expiresAt,
  confirmedAt: null,
};

    const booking =
      await this._bookingRepository.createBooking(bookingData);

    return {
      success: true,
      message: "Booking created successfully. Complete your payment",
      statusCode: 201,
      booking,
    };
  }

  // Get one booking for passenger
  async getBookingByPassenger(
    bookingId: string,
    passengerId: string,
  ): Promise<IBookingServiceResult> {
    if (
      !Types.ObjectId.isValid(bookingId) ||
      !Types.ObjectId.isValid(passengerId)
    ) {
      return {
        success: false,
        message: "Invalid booking ID",
        statusCode: 400,
      };
    }

    const booking =
      await this._bookingRepository.findBookingByPassenger(
        bookingId,
        passengerId,
      );

    if (!booking) {
      return {
        success: false,
        message: "Booking not found",
        statusCode: 404,
      };
    }

    if (
      booking.bookingStatus !== "CONFIRMED" ||
      booking.paymentStatus !== "SUCCESS"
    ) {
      return {
        success: false,
        message: "This booking is not confirmed",
        statusCode: 400,
      };
    }

    if (
      !booking.ticketQrToken ||
      !["VALID", "BOARDED"].includes(booking.ticketStatus)
    ) {
      return {
        success: false,
        message: "Ticket QR code is not available",
        statusCode: 400,
      };
    }

    return {
      success: true,
      message: "Booking retrieved successfully",
      statusCode: 200,
      booking,
    };
  }

  // Get all bookings for passenger
  async getBookingsByPassenger(
    passengerId: string,
  ): Promise<IBookingServiceResult> {
    if (!Types.ObjectId.isValid(passengerId)) {
      return {
        success: false,
        message: "Invalid passenger ID",
        statusCode: 400,
      };
    }

    const bookings =
      await this._bookingRepository.findBookingsByPassenger(
        passengerId,
      );

    return {
      success: true,
      message: "Bookings retrieved successfully",
      statusCode: 200,
      bookings,
    };
  }
 
  
async cancelBooking(
  bookingId: string,
  passengerId: string,
  cancellationReason: string,
): Promise<IBookingServiceResult> {
  if (
    !Types.ObjectId.isValid(bookingId) ||
    !Types.ObjectId.isValid(passengerId)
  ) {
    return {
      success: false,
      message: "Invalid booking ID",
      statusCode: 400,
    };
  }

  if (typeof cancellationReason !== "string") {
    return {
      success: false,
      message: "Please provide a cancellation reason",
      statusCode: 400,
    };
  }

  const normalizedCancellationReason = cancellationReason.trim();

  if (
    normalizedCancellationReason.length < 5 ||
    normalizedCancellationReason.length > 500
  ) {
    return {
      success: false,
      message: "Cancellation reason must be between 5 and 500 characters",
      statusCode: 400,
    };
  }

  const booking =
    await this._bookingRepository.findBookingForCancellation(
      bookingId,
      passengerId,
    );

  if (!booking) {
    return {
      success: false,
      message: "Booking not found",
      statusCode: 404,
    };
  }

  if (booking.bookingStatus === "CANCELLED") {
    return {
      success: false,
      message: "This booking is already cancelled",
      statusCode: 400,
    };
  }

  if (booking.bookingStatus === "CANCELLATION_PENDING") {
    return {
      success: false,
      message: "Your cancellation request is already being processed",
      statusCode: 409,
    };
  }

  if (
    booking.bookingStatus !== "CONFIRMED" ||
    booking.paymentStatus !== "SUCCESS"
  ) {
    return {
      success: false,
      message: "Only confirmed and paid bookings can be cancelled",
      statusCode: 400,
    };
  }

  if (booking.ticketStatus === "BOARDED") {
    return {
      success: false,
      message: "You cannot cancel a ticket that has already been used",
      statusCode: 400,
    };
  }

  if (booking.ticketStatus !== "VALID") {
    return {
      success: false,
      message: "This ticket cannot be cancelled",
      statusCode: 400,
    };
  }

  const trip = await this._passengerTripRepository.findTripById(
    booking.tripId.toString(),
  );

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
      message: "This trip cannot be cancelled",
      statusCode: 400,
    };
  }

  const departureTime = new Date(trip.departureAt).getTime();

  if (!Number.isFinite(departureTime)) {
    return {
      success: false,
      message: "Invalid trip departure time",
      statusCode: 400,
    };
  }

  const remainingTime = departureTime - Date.now();

  const minimumTime =
    MINIMUM_CANCELLATION_HOURS * 60 * 60 * 1000;

  if (remainingTime < minimumTime) {
    return {
      success: false,
      message:
        "Bookings can only be cancelled at least 24 hours before departure",
      statusCode: 400,
    };
  }

  const refundAmount = Math.round(booking.totalAmount * 100);

  if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
    return {
      success: false,
      message: "Invalid refund amount",
      statusCode: 400,
    };
  }

  const refundStarted =
    await this._bookingRepository.markRefundInitiating(
      bookingId,
      refundAmount,
      normalizedCancellationReason,
    );

  if (!refundStarted) {
    return {
      success: false,
      message: "Unable to start cancellation. Please try again",
      statusCode: 409,
    };
  }

  const refundResult =
    await this._paymentService.refundPayment(
      bookingId,
      refundAmount,
    );

  if (!refundResult.success) {
    if (refundResult.outcomeUnknown) {
      await this._bookingRepository.markRefundUnknown(
        bookingId,
        refundResult.message,
      );

      return {
        success: false,
        message:
          "Your refund request is being checked. Please do not submit another cancellation request",
        statusCode: 202,
      };
    }

    const failedBooking =
      await this._bookingRepository.markRefundInitiationFailed(
        bookingId,
        refundResult.message,
      );

    return {
      success: false,
      message: refundResult.message,
      statusCode: refundResult.statusCode,
      ...(failedBooking ? { booking: failedBooking } : {}),
    };
  }

  if (!refundResult.data?.refundId) {
    await this._bookingRepository.markRefundUnknown(
      bookingId,
      "Razorpay returned an unexpected refund response",
    );

    return {
      success: false,
      message:
        "Refund status is being checked. Please do not retry cancellation",
      statusCode: 202,
    };
  }

  const pendingBooking =
    await this._bookingRepository.markRefundPending(
      bookingId,
      refundResult.data.refundId,
    );

  if (!pendingBooking) {
    await this._bookingRepository.markRefundUnknown(
      bookingId,
      "Refund was accepted but booking update failed",
      refundResult.data.refundId,
    );

    return {
      success: false,
      message:
        "Refund request received. We are checking its status",
      statusCode: 202,
    };
  }

  const releasedTrip =
    await this._tripRepository.releaseSeatsAfterCancellation(
      booking.tripId.toString(),
      booking.seats.map((seat) => seat.seatId),
      new Types.ObjectId(bookingId),
    );

  if (!releasedTrip) {
    console.error(
      "Failed to release seats after cancellation:",
      {
        bookingId,
        tripId: booking.tripId.toString(),
        seatIds: booking.seats.map((seat) => seat.seatId),
      },
    );
  }

  return {
    success: true,
    message: releasedTrip
      ? "Cancellation request submitted. Seats are now available and your refund is being processed"
      : "Cancellation request submitted. Your refund is being processed, but seat release needs attention",
    statusCode: 202,
    booking: pendingBooking,
  };
}

}

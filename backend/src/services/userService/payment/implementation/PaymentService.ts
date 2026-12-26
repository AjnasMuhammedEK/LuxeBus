import { inject, injectable } from "inversify";
import { createHmac, timingSafeEqual } from "crypto";
import { Types } from "mongoose";
import Razorpay from "razorpay";

import { TYPES } from "../../../../DI/types";

import type { IBooking } from "../../../../types/booking";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";
import type { ITripRepository } from "../../../../repositories/trip/interfaces/ITripRepository";

import type { ISeatLockService } from "../../seatLock/interfaces/ISeatLockService";

import type { INotificationService } from "../../../notification/interfaces/INotificationService";
import type { IEmailService } from "../../../email/interface/IEmailService";
import type { IUserRepository } from "../../../../repositories/userRepository/interface/IUserRepository";
import type {
  IPaymentService,
  IPaymentServiceResult,
  IPaymentOrderData,
  IPaymentRefundData,
} from "../interfaces/IPaymentService";

@injectable()
export class PaymentService implements IPaymentService {
  private razorpay: Razorpay;

  constructor(
    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,

    @inject(TYPES.TripRepository)
    private _tripRepository: ITripRepository,

    @inject(TYPES.SeatLockService)
    private _seatLockService: ISeatLockService,

    @inject(TYPES.NotificationService)
    private _notificationService: INotificationService,

    @inject(TYPES.EmailService)
    private _emailService: IEmailService,

    @inject(TYPES.UserRepository)
    private _userRepository: IUserRepository,
  ) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay environment variables are missing");
    }

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  async createPaymentOrder(
    bookingId: string,
    passengerId: string,
  ): Promise<IPaymentServiceResult<IPaymentOrderData>> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return {
        success: false,
        message: "Invalid booking ID",
        statusCode: 400,
      };
    }

    const booking = await this._bookingRepository.findBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found",
        statusCode: 404,
      };
    }

    if (booking.passengerId.toString() !== passengerId) {
      return {
        success: false,
        message: "You are not authorized to access this booking",
        statusCode: 403,
      };
    }
    if (
      booking.bookingStatus !== "PENDING_PAYMENT" ||
      booking.paymentStatus !== "PENDING"
    ) {
      return {
        success: false,
        message: "This booking is not awaiting payment",
        statusCode: 400,
      };
    }

    if (new Date(booking.expiresAt).getTime() <= Date.now()) {
      return {
        success: false,
        message: "Booking payment session has expired",
        statusCode: 410,
      };
    }

    if (!Number.isFinite(booking.totalAmount) || booking.totalAmount <= 0) {
      return {
        success: false,
        message: "Invalid booking amount",
        statusCode: 400,
      };
    }

    const tripId = booking.tripId.toString();
    const seatIds = booking.seats.map((seat) => seat.seatId);

    const locksValid = await this._seatLockService.verifySeatLocks(
      tripId,
      passengerId,
      seatIds,
    );

    if (!locksValid) {
      return {
        success: false,
        message: "Your seat locks have expired. Please select your seats again",
        statusCode: 409,
      };
    }

    const keyId = process.env.RAZORPAY_KEY_ID!;

    if (booking.payment.razorpayOrderId) {
      return {
        success: true,
        message: "Payment order already exists",
        statusCode: 200,
        data: {
          bookingId,
          orderId: booking.payment.razorpayOrderId,
          amount: Math.round(booking.totalAmount * 100),
          currency: booking.currency,
          keyId,
        },
      };
    }

    const amount = Math.round(booking.totalAmount * 100);

    const order = await this.razorpay.orders.create({
      amount,
      currency: booking.currency,
      receipt: booking.bookingReference.slice(0, 40),
      notes: {
        bookingId,
        bookingReference: booking.bookingReference,
      },
    });

    const updatedBooking = await this._bookingRepository.saveRazorpayOrderId(
      bookingId,
      order.id,
    );

    if (!updatedBooking) {
      return {
        success: false,
        message: "Unable to save payment order. Please retry",
        statusCode: 409,
      };
    }

    return {
      success: true,
      message: "Payment order created successfully",
      statusCode: 200,
      data: {
        bookingId,
        orderId: order.id,
        amount: Number(order.amount),
        currency: order.currency,
        keyId,
      },
    };
  }


async verifyPayment(
  bookingId: string,
  passengerId: string,
  orderId: string,
  paymentId: string,
  signature: string,
): Promise<IPaymentServiceResult<IBooking>> {
  if (
    !Types.ObjectId.isValid(bookingId) ||
    !orderId ||
    !paymentId ||
    !signature
  ) {
    return {
      success: false,
      message: "Invalid payment verification details",
      statusCode: 400,
    };
  }

  const booking = await this._bookingRepository.findBookingById(bookingId);

  if (!booking) {
    return {
      success: false,
      message: "Booking not found",
      statusCode: 404,
    };
  }

  if (booking.passengerId.toString() !== passengerId) {
    return {
      success: false,
      message: "You are not authorized to verify this booking",
      statusCode: 403,
    };
  }

  if (
    booking.bookingStatus === "CONFIRMED" &&
    booking.paymentStatus === "SUCCESS" &&
    booking.payment.razorpayOrderId === orderId &&
    booking.payment.razorpayPaymentId === paymentId
  ) {
    const confirmedBooking =
      await this._bookingRepository.findBookingByPassenger(
        bookingId,
        passengerId,
      );

    if (
      !confirmedBooking ||
      confirmedBooking.ticketStatus !== "VALID" ||
      !confirmedBooking.ticketQrToken
    ) {
      return {
        success: false,
        message:
          "Payment is confirmed, but ticket details could not be retrieved",
        statusCode: 409,
      };
    }

    return {
      success: true,
      message: "Payment already verified",
      statusCode: 200,
      data: confirmedBooking,
    };
  }

  if (
    booking.bookingStatus !== "PENDING_PAYMENT" ||
    booking.paymentStatus !== "PENDING"
  ) {
    return {
      success: false,
      message: "Booking is not awaiting payment",
      statusCode: 409,
    };
  }

  if (booking.payment.razorpayOrderId !== orderId) {
    return {
      success: false,
      message: "Payment order does not match this booking",
      statusCode: 400,
    };
  }

  if (new Date(booking.expiresAt).getTime() <= Date.now()) {
    return {
      success: false,
      message: "Booking has expired. Payment requires reconciliation",
      statusCode: 410,
    };
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (!secret) {
    throw new Error("Razorpay secret is not configured");
  }

  if (!/^[a-f0-9]{64}$/i.test(signature)) {
    return {
      success: false,
      message: "Invalid payment signature",
      statusCode: 400,
    };
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  const receivedBuffer = Buffer.from(signature, "hex");

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    return {
      success: false,
      message: "Invalid payment signature",
      statusCode: 400,
    };
  }

  const payment = await this.razorpay.payments.fetch(paymentId);

  const expectedAmount = Math.round(booking.totalAmount * 100);

  if (
    String(payment.order_id) !== orderId ||
    payment.amount !== expectedAmount ||
    payment.currency !== booking.currency
  ) {
    return {
      success: false,
      message: "Payment details do not match the booking",
      statusCode: 400,
    };
  }

  if (payment.status === "failed") {
    const failedBooking = await this._bookingRepository.markPaymentFailed(
      bookingId,
      orderId,
    );

    if (failedBooking) {
      await this._seatLockService.releaseSeats(
        booking.tripId.toString(),
        passengerId,
        booking.seats.map((seat) => seat.seatId),
      );
    }

    return {
      success: false,
      message: "Payment failed",
      statusCode: 400,
    };
  }

  if (payment.status !== "captured") {
    return {
      success: false,
      message: "Payment has not been captured yet",
      statusCode: 409,
    };
  }

  if (!booking._id) {
    throw new Error("Booking ID is missing");
  }

  const tripId = booking.tripId.toString();
  const seatIds = booking.seats.map((seat) => seat.seatId);
  const bookingObjectId = new Types.ObjectId(booking._id);

  const locksValid = await this._seatLockService.verifySeatLocks(
    tripId,
    passengerId,
    seatIds,
  );

  if (!locksValid) {
    return {
      success: false,
      message:
        "Payment was received, but seat locks have expired. Booking reconciliation is required.",
      statusCode: 409,
    };
  }

  const updatedTrip = await this._tripRepository.updateSeatsAfterPayment(
    tripId,
    seatIds,
    bookingObjectId,
  );

  if (!updatedTrip) {
    return {
      success: false,
      message:
        "Payment was received, but seats could not be confirmed. Payment reconciliation is required.",
      statusCode: 409,
    };
  }

  const confirmedBooking = await this._bookingRepository.confirmBooking(
    bookingId,
    orderId,
    paymentId,
  );

  if (!confirmedBooking) {
    return {
      success: false,
      message:
        "Payment was received and seats are reserved, but booking confirmation is pending. Please retry or contact support.",
      statusCode: 409,
    };
  }

  if (
    confirmedBooking.ticketStatus !== "VALID" ||
    !confirmedBooking.ticketQrToken
  ) {
    return {
      success: false,
      message:
        "Payment was confirmed, but QR ticket generation failed. Please contact support.",
      statusCode: 500,
    };
  }

  try {
    const passenger = await this._userRepository.findUserById(
      confirmedBooking.passengerId.toString(),
    );

    if (!passenger) {
      throw new Error("Passenger not found");
    }

    await this._emailService.sendBookingConfirmationEmail(
      passenger.email,
      passenger.name,
      confirmedBooking,
    );
  } catch (error) {
    console.error("Failed to send booking confirmation email:", error);
  }

  try {
    await this._notificationService.createNewBookingNotification(
      confirmedBooking.operatorId.toString(),
      bookingId,
      confirmedBooking.bookingReference,
    );
  } catch (error) {
    console.error("Failed to create operator booking notification:", error);
  }

  await this._seatLockService.releaseSeats(tripId, passengerId, seatIds);

  return {
    success: true,
    message: "Payment verified and booking confirmed successfully",
    statusCode: 200,
    data: confirmedBooking,
  };
}

  async refundPayment(
    bookingId: string,
    amount: number,
  ): Promise<IPaymentServiceResult<IPaymentRefundData>> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return {
        success: false,
        message: "Invalid booking ID",
        statusCode: 400,
      };
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return {
        success: false,
        message: "Invalid refund amount",
        statusCode: 400,
      };
    }

    const booking = await this._bookingRepository.findBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found",
        statusCode: 404,
      };
    }

    if (
      booking.bookingStatus !== "CONFIRMED" ||
      booking.paymentStatus !== "SUCCESS" ||
      !booking.payment.razorpayPaymentId
    ) {
      return {
        success: false,
        message: "Booking is not eligible for a refund",
        statusCode: 409,
      };
    }

    const expectedAmount = Math.round(booking.totalAmount * 100);

    if (amount !== expectedAmount) {
      return {
        success: false,
        message: "Refund amount does not match the booking amount",
        statusCode: 400,
      };
    }

    const payment = await this.razorpay.payments.fetch(
      booking.payment.razorpayPaymentId,
    );

    if (
      payment.status !== "captured" ||
      payment.amount !== expectedAmount ||
      payment.currency !== booking.currency
    ) {
      return {
        success: false,
        message: "Payment is not eligible for a refund",
        statusCode: 409,
      };
    }

    if (Number(payment.amount_refunded ?? 0) > 0) {
      return {
        success: false,
        message:
          "This payment already has a refund. Reconciliation is required.",
        statusCode: 409,
      };
    }

    try {
      const refund = await this.razorpay.payments.refund(
        booking.payment.razorpayPaymentId,
        {
          amount,
          notes: {
            bookingId,
            bookingReference: booking.bookingReference,
          },
        },
      );

      return {
        success: true,
        message: "Refund request submitted successfully",
        statusCode: 200,
        data: {
          refundId: refund.id,
          status: refund.status,
          amount: Number(refund.amount),
        },
      };
    } catch {
      return {
        success: false,
        message:
          "Refund outcome could not be confirmed. Reconciliation is required before retrying.",
        statusCode: 502,
      };
    }
  }

  async fetchRefundStatus(
    refundId: string,
  ): Promise<IPaymentServiceResult<IPaymentRefundData>> {
    if (!refundId || typeof refundId !== "string") {
      return {
        success: false,
        message: "Invalid refund ID",
        statusCode: 400,
      };
    }

    try {
      const refund = await this.razorpay.refunds.fetch(refundId);

      return {
        success: true,
        message: "Refund status fetched successfully",
        statusCode: 200,
        data: {
          refundId: refund.id,
          status: refund.status,
          amount: Number(refund.amount),
        },
      };
    } catch (error) {
      console.error("Failed to fetch Razorpay refund status:", error);

      return {
        success: false,
        message: "Unable to fetch refund status from Razorpay",
        statusCode: 502,
      };
    }
  }
}

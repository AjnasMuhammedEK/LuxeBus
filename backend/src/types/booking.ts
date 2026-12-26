
import type { Types } from "mongoose";
import type { ITripSeat } from "./trip";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CANCELLATION_PENDING"
  | "PAYMENT_FAILED"
  | "EXPIRED"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED";

export type TicketStatus =
  | "PENDING"
  | "VALID"
  | "BOARDED"
  | "CANCELLED";

export type RefundStatus =
  | "NONE"
  | "INITIATING"
  | "PENDING"
  | "PROCESSED"
  | "FAILED"
  | "UNKNOWN";

export interface IBookingPoint {
  name: string;
  address: string;
  placeId: string;
}

export interface IBookingSeat {
  seatId: string;
  seatNumber: string;
  type: ITripSeat["type"];
  fare: number;
}

export interface IBookingPayment {
  gateway: "RAZORPAY";
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: Date | null;
}

export interface IBookingRefund {
  razorpayRefundId: string | null;
  status: RefundStatus;
  amount: number;
  initiatedAt: Date | null;
  processedAt: Date | null;
  failureReason: string | null;
}

export interface IBooking {
  _id?: Types.ObjectId;

  bookingReference: string;

  passengerId: Types.ObjectId;
  tripId: Types.ObjectId;
  operatorId: Types.ObjectId;

  seats: IBookingSeat[];

  boardingPoint: IBookingPoint;
  droppingPoint: IBookingPoint;

  totalAmount: number;
  currency: "INR";

  cancellationReason?: string | null;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;

  payment: IBookingPayment;

  refund?: IBookingRefund;

  ticketStatus: TicketStatus;
  ticketQrToken: string | null;

  checkedInBy: Types.ObjectId | null;
  checkedInAt: Date | null;

  expiresAt: Date;
  confirmedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPassengerTicketData extends IBooking {
  ticketQrToken: string;
}

export type ConfirmationEmailStatus =
  | "PENDING"
  | "SENDING"
  | "SENT"
  | "FAILED";
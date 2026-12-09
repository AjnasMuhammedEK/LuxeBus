
import type { IBooking } from "../../../../types/booking";

export interface IPaymentServiceResult<T = unknown> {
  success: boolean;
  message: string;
  statusCode: number;
  data?: T;
  outcomeUnknown?: boolean;
}

export interface IPaymentOrderData {
  bookingId: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface IPaymentRefundData {
  refundId: string;
  status: string;
  amount: number;
}

export interface IPaymentService {
  createPaymentOrder(
    bookingId: string,
    passengerId: string,
  ): Promise<IPaymentServiceResult<IPaymentOrderData>>;

  verifyPayment(
    bookingId: string,
    passengerId: string,
    orderId: string,
    paymentId: string,
    signature: string,
  ): Promise<IPaymentServiceResult<IBooking>>;

  refundPayment(
    bookingId: string,
    amount: number,
  ): Promise<IPaymentServiceResult<IPaymentRefundData>>;

  fetchRefundStatus(
    refundId: string,
  ): Promise<IPaymentServiceResult<IPaymentRefundData>>;
}

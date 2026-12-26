import type { IBooking } from "../../../types/booking";

export interface IBookingRepository {
  createBooking(data: IBooking): Promise<IBooking>;

  findBookingById(bookingId: string): Promise<IBooking | null>;

  findActivePendingBookings(
    tripId: string,
    seatIds: string[],
  ): Promise<IBooking[]>;

  updateBooking(
    bookingId: string,
    data: Partial<IBooking>,
  ): Promise<IBooking | null>;

  findExpiredPendingBookings(): Promise<IBooking[]>;

  expirePendingBooking(bookingId: string): Promise<IBooking | null>;

  saveRazorpayOrderId(
    bookingId: string,
    orderId: string,
  ): Promise<IBooking | null>;

  confirmBooking(
    bookingId: string,
    orderId: string,
    paymentId: string,
  ): Promise<IBooking | null>;

  markPaymentFailed(
    bookingId: string,
    orderId: string,
  ): Promise<IBooking | null>;

  findBookingByPassenger(
    bookingId: string,
    passengerId: string,
  ): Promise<IBooking | null>;

  findBookingsByPassenger(passengerId: string): Promise<IBooking[]>;

  findBookingForCancellation(
    bookingId: string,
    passengerId: string,
  ): Promise<IBooking | null>;

markRefundInitiating(
  bookingId: string,
  amount: number,
  cancellationReason: string,
): Promise<IBooking | null>;

  markRefundPending(
    bookingId: string,
    refundId: string,
  ): Promise<IBooking | null>;

  markRefundInitiationFailed(
    bookingId: string,
    reason: string,
  ): Promise<IBooking | null>;

  markRefundUnknown(
    bookingId: string,
    reason: string,
    refundId?: string,
  ): Promise<IBooking | null>;

  findBookingByRefundId(refundId: string): Promise<IBooking | null>;

  markRefundProcessed(refundId: string): Promise<IBooking | null>;

  markRefundFailed(refundId: string, reason: string): Promise<IBooking | null>;

  findBookingsByOperator(
    operatorId: string,
    page: number,
    limit: number,
    search?: string,
    tripId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{
    bookings: IBooking[];
    total: number;
  }>;

  findBookingDetailsByOperator(
    bookingId: string,
    operatorId: string,
  ): Promise<IBooking | null>;

  findBookingByReferenceForStaff(
    bookingReference: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null>;

  findBookingDetailsForStaff(
    bookingId: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null>;

  findBookingsByTripForStaff(
    tripId: string,
    operatorId: string,
  ): Promise<IBooking[]>;

  updateBoardingStatusForStaff(
    bookingId: string,
    tripId: string,
    operatorId: string,
    staffId: string,
  ): Promise<IBooking | null>;

  findBookingByQrTokenForStaff(
    qrToken: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null>;

  findPendingRefundBookings(limit?: number): Promise<IBooking[]>;

  findPassengerIdsByTrip(
  tripId: string,
  operatorId: string,
): Promise<string[]>;
}

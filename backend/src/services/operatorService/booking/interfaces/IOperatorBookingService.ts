
import type { IBooking } from "../../../../types/booking";

export interface IOperatorBookingServiceResult {
  success: boolean;
  message: string;
  statusCode: number;
  bookings?: IBooking[];
  booking?: IBooking;
  total?: number;
}

export interface IOperatorBookingService {
  getBookingsByOperator(
    operatorId: string,
    page: number,
    limit: number,
    search?: string,
    tripId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<IOperatorBookingServiceResult>;

  getBookingDetailsByOperator(
    bookingId: string,
    operatorId: string,
  ): Promise<IOperatorBookingServiceResult>;
}

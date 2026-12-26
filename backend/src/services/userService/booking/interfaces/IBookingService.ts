
import type {
  IBooking,
} from "../../../../types/booking";

export interface IBookingServiceResult {
  success: boolean;
  message: string;
  statusCode: number;
  booking?: IBooking;
  bookings?: IBooking[];
}

export interface IBookingService {
createBooking(
  tripId: string,
  passengerId: string,
  seatIds: string[],
  boardingPointPlaceId: string,
  droppingPointPlaceId: string,
): Promise<IBookingServiceResult>;

  getBookingByPassenger(
    bookingId: string,
    passengerId: string,
  ): Promise<IBookingServiceResult>;

  getBookingsByPassenger(
    passengerId: string,
  ): Promise<IBookingServiceResult>;

cancelBooking(
  bookingId: string,
  passengerId: string,
  cancellationReason: string,
): Promise<IBookingServiceResult>;
}

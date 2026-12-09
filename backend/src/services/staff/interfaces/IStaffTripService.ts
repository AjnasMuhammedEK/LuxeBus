
import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  TripStatus,
} from "../../../types/trip";

import type { IBooking } from "../../../types/booking";

export interface IStaffTripService {
  getAssignedTrips(
    staffId: string,
    query: ITripListQuery,
  ): Promise<ITripListResponse>;

  getTripById(
    tripId: string,
    staffId: string,
  ): Promise<ITrip>;

  getTripBookings(
    tripId: string,
    staffId: string,
  ): Promise<IBooking[]>;

  getBookingDetails(
    bookingId: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking>;

  verifyPassenger(
    bookingReference: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking>;

  updateBoardingStatus(
    bookingId: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking>;

  updateTripStatus(
    tripId: string,
    staffId: string,
    status: TripStatus,
  ): Promise<ITrip>;

  completeJourney(
    tripId: string,
    staffId: string,
  ): Promise<ITrip>;

  scanQrToken(
    qrToken: string,
    tripId: string,
    staffId: string,
  ): Promise<IBooking>;
}

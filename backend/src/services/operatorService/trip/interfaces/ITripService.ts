
import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  IUpdateTripDTO,
  TripStatus,
} from "../../../../types/trip";

import type { IBooking } from "../../../../types/booking";

export interface ITripService {
  getTrips(
    operatorId: string,
    query: ITripListQuery,
  ): Promise<ITripListResponse>;

  getTripById(
    tripId: string,
    operatorId: string,
  ): Promise<ITrip>;

  getTripBookings(
    tripId: string,
    operatorId: string,
  ): Promise<IBooking[]>;

  updateTripStatus(
    tripId: string,
    operatorId: string,
    status: TripStatus,
  ): Promise<ITrip>;

  updateTrip(
    tripId: string,
    operatorId: string,
    data: IUpdateTripDTO,
  ): Promise<ITrip>;
}

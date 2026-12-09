import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  IUpdateTripDTO,
  TripStatus,
} from "../../../../types/trip";

export interface ITripService {
  getTrips(
    operatorId: string,
    query: ITripListQuery,
  ): Promise<ITripListResponse>;

  getTripById(
    tripId: string,
    operatorId: string,
  ): Promise<ITrip>;

  updateTripStatus(
    tripId: string,
    operatorId: string,
    status: TripStatus,
  ): Promise<ITrip>;
 

updateTrip(
  tripId: string,
  operatorId: string,
  data: IUpdateTripDTO
): Promise<ITrip>;
}
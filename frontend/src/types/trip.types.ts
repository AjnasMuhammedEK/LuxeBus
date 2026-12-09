export type TripStatus =
  | "SCHEDULED"
  | "STARTED"
  | "COMPLETED"
  | "CANCELLED";
  
export type TripSeatStatus = "AVAILABLE" | "LOCKED" | "BOOKED";

export interface ITripLocation {
  name: string;
  address: string;
  placeId: string;
  latitude: number;
  longitude: number;
}

export interface ITripStop extends ITripLocation {
  order: number;
  isBoardingPoint: boolean;
  isDroppingPoint: boolean;
}

export interface ITripRouteSnapshot {
  routeName: string;
  origin: ITripLocation;
  destination: ITripLocation;
  stops: ITripStop[];
  distanceInMeters: number;
  estimatedDurationInSeconds: number;
}

export interface ITripSeatLayoutSnapshot {
  name: string;
  slug: string;
  busType: string;
  totalCapacity: number;
  decks: unknown[];
  seats: unknown[];
  elements: unknown[];
}

export interface ITripBusSnapshot {
  manufacturer: string;
  model: string;
  registrationNumber: string;
  busType: string;
  seatLayoutSnapshot: ITripSeatLayoutSnapshot;
}

export interface ITripStaffSnapshot {
  fullName: string;
  phone: string;
  role: "driver" | "conductor";
}

export interface ITripSeat {
  seatId: string;
  seatNumber: string;
  type: string;
  deck: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
  status: TripSeatStatus;
  lockedUntil: string | null;
  bookingId: string | null;
}

export interface ITrip {
  _id: string;
  operatorId: string;
  tripScheduleId: string;

  routeId: string;
  busId: string;
  driverId: string;
  conductorId: string;

  tripDate: string;
  departureTime: string;
  departureAt: string;
  arrivalAt: string;

  routeSnapshot: ITripRouteSnapshot;
  busSnapshot: ITripBusSnapshot;

  driverSnapshot: ITripStaffSnapshot;
  conductorSnapshot: ITripStaffSnapshot;

  seats: ITripSeat[];

  ticketPrice: number;
  status: TripStatus;

  createdAt?: string;
  updatedAt?: string;
}

export interface ITripListQuery {
  page: number;
  limit: number;
  search?: string;
  startDate?: string;
  endDate?: string;
  routeId?: string;
  busId?: string;
  status?: TripStatus;
}

export interface ITripListResponse {
  trips: ITrip[];
  total: number;
  totalPages: number;
}

export interface IUpdateTripStatusDTO {
  status: TripStatus;
}

export interface IUpdateTripDTO {
  busId: string;
  driverId: string;
  conductorId: string;
  departureTime: string;
  arrivalTime: string;
  ticketPrice: number;
}

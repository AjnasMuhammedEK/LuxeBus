
import type { IBusSeatLayoutSnapshot } from "@/types/fleet.types";

export type StaffTripStatus =
  | "SCHEDULED"
  | "STARTED"
  | "COMPLETED"
  | "CANCELLED";

export type StaffTripSeatStatus = "AVAILABLE" | "LOCKED" | "BOOKED";

export interface IStaffTripSeat {
  seatId: string;
  seatNumber: string;
  status: StaffTripSeatStatus;
  lockedUntil?: string | null;
  bookingId?: string | null;
}

export interface IStaffTrip {
  _id: string;
  tripDate: string;
  departureTime: string;
  departureAt: string;
  arrivalAt?: string;
  ticketPrice: number;
  status: StaffTripStatus;

  routeSnapshot: {
    routeName?: string;
    origin: {
      name: string;
    };
    destination: {
      name: string;
    };
  };

  busSnapshot: {
    registrationNumber?: string;
    busName?: string;
    busType?: string;
    seatLayoutSnapshot?: IBusSeatLayoutSnapshot;
  };

  driverSnapshot?: {
    fullName?: string;
    phone?: string;
  };

  conductorSnapshot?: {
    fullName?: string;
    phone?: string;
  };

  seats: IStaffTripSeat[];
}

export interface IStaffTripListQuery {
  page: number;
  limit: number;
  search?: string;
  startDate?: string;
  endDate?: string;
  status?: StaffTripStatus;
}

export interface IStaffTripListResponse {
  trips: IStaffTrip[];
  total: number;
  totalPages: number;
}

export interface IStaffBooking {
  _id: string;
  bookingReference: string;
  bookingStatus: string;
  paymentStatus: string;
  ticketStatus: string;
  totalAmount: number;

  seats: {
    seatId: string;
    seatNumber: string;
    fare: number;
  }[];

  passengerId?: {
    name: string;
    email: string;
    phone: string;
  };

  checkedInAt?: string;
  checkedInBy?: {
    fullName: string;
    phone: string;
    role: string;
  };
}

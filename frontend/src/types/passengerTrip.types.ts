
import type {
  BusDeck,
  BusType,
  IDeckConfig,
  ILayoutElement,
  SeatType,
} from "./fleet.types";

export type TripStatus =
  | "SCHEDULED"
  | "STARTED"
  | "COMPLETED"
  | "CANCELLED";

export type TripSeatStatus = "AVAILABLE" | "LOCKED" | "BOOKED";

export type TicketStatus =
  | "PENDING"
  | "VALID"
  | "BOARDED"
  | "CANCELLED";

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

export type RefundStatus =
  | "NONE"
  | "INITIATING"
  | "PENDING"
  | "PROCESSED"
  | "FAILED"
  | "UNKNOWN";

export interface IPassengerTripLocation {
  name: string;
  address: string;
  placeId: string;
  latitude: number;
  longitude: number;
}

export interface IPassengerTripStop extends IPassengerTripLocation {
  order: number;
  isBoardingPoint: boolean;
  isDroppingPoint: boolean;
}

export interface IPassengerTripSeat {
  seatId: string;
  seatNumber: string;
  type: SeatType;
  deck: BusDeck;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
  status: TripSeatStatus;
  lockedUntil?: string | null;
  bookingId?: string | null;
}

export interface IPassengerSeatLayoutSnapshot {
  name: string;
  slug: string;
  busType: BusType;
  totalCapacity: number;
  decks: IDeckConfig[];
  seats: Omit<
    IPassengerTripSeat,
    "status" | "lockedUntil" | "bookingId"
  >[];
  elements: ILayoutElement[];
}

export interface IPassengerTrip {
  _id: string;

  operatorId: {
    _id: string;
    legalEntityName: string;
  };

  tripDate: string;
  departureTime: string;
  departureAt: string;
  arrivalAt: string;
  ticketPrice: number;
  status: TripStatus;

  routeSnapshot: {
    routeName: string;
    origin: IPassengerTripLocation;
    destination: IPassengerTripLocation;
    stops: IPassengerTripStop[];
    distanceInMeters: number;
    estimatedDurationInSeconds: number;
  };

  busSnapshot: {
    manufacturer: string;
    model: string;
    registrationNumber: string;
    busType: string;
    seatLayoutSnapshot: IPassengerSeatLayoutSnapshot;
  };

  seats: IPassengerTripSeat[];
}

export interface IPassengerBookingRoutePoint {
  name: string;
  address: string;
  placeId: string;
}

export interface IPassengerBooking {
  _id: string;
  bookingReference: string;
  passengerId: string;
  tripId: string;

  operatorId: {
    _id: string;
    legalEntityName: string;
  };

  seats: {
    seatId: string;
    seatNumber: string;
    type: SeatType;
    fare: number;
  }[];

  // Selected boarding and dropping points
  boardingPoint: IPassengerBookingRoutePoint;
  droppingPoint: IPassengerBookingRoutePoint;

  totalAmount: number;
  currency: "INR";

  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  ticketStatus: TicketStatus;

  refund: {
    status: RefundStatus;
    amount: number;
    refundId?: string | null;
    reason?: string | null;
    processedAt?: string | null;
  };

  ticketQrToken: string | null;
  checkedInBy: string | null;
  checkedInAt: string | null;

  expiresAt: string;
  confirmedAt: string | null;
}

export interface IPassengerBookingListItem
  extends Omit<IPassengerBooking, "tripId"> {
  tripId: IPassengerTrip;
}

export interface IPaymentOrderData {
  bookingId: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface IPaymentVerificationData {
  bookingId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

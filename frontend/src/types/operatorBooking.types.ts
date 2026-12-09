
export type OperatorBookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PAYMENT_FAILED"
  | "EXPIRED"
  | "CANCELLED";

export type OperatorPaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED";

export type OperatorTicketStatus =
  | "PENDING"
  | "VALID"
  | "BOARDED"
  | "CANCELLED";

export interface IOperatorBookingQuery {
  page: number;
  limit: number;
  search?: string;
  tripId?: string;
  startDate?: string;
  endDate?: string;
}

export interface IOperatorBookingPassenger {
  name: string;
  email: string;
  phone: string;
}

export interface IOperatorBookingStaff {
  fullName: string;
  phone: string;
  role: string;
}

export interface IOperatorBookingSeat {
  seatId: string;
  seatNumber: string;
  type: string;
  fare: number;
}

export interface IOperatorBookingPayment {
  gateway: "RAZORPAY";
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
}

export interface IOperatorBookingTrip {
  _id: string;
  tripDate: string;
  departureTime: string;
  departureAt: string;
  arrivalAt: string;
  status: string;
  ticketPrice: number;

  routeSnapshot: {
    routeName: string;
    origin: {
      name: string;
    };
    destination: {
      name: string;
    };
  };

  busSnapshot: {
    manufacturer: string;
    model: string;
    registrationNumber: string;
    busType: string;
  };

  driverSnapshot: {
    fullName: string;
    phone: string;
    role: "driver" | "conductor";
  };

  conductorSnapshot: {
    fullName: string;
    phone: string;
    role: "driver" | "conductor";
  };
}

export interface IOperatorBooking {
  _id: string;
  bookingReference: string;
  passengerId: IOperatorBookingPassenger;
  tripId: IOperatorBookingTrip;
  operatorId: string;
  seats: IOperatorBookingSeat[];
  totalAmount: number;
  currency: "INR";
  bookingStatus: OperatorBookingStatus;
  paymentStatus: OperatorPaymentStatus;
  payment: IOperatorBookingPayment;
  ticketStatus: OperatorTicketStatus;
  checkedInBy: IOperatorBookingStaff | null;
  checkedInAt: string | null;
  expiresAt: string;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

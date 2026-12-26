import { passengerApi } from "@/services/passengerApi";
import type {
  IPassengerBooking,
  IPassengerBookingListItem,
  IPassengerTrip,
  IPaymentOrderData,
  IPaymentVerificationData,
} from "../../../types/passengerTrip.types";
import { USER_BASE_ROUTE } from "@/constants/apiRoutes";

interface IApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ISeatLockResponse {
  success: boolean;
  message: string;
  statusCode: number;
  lockedSeatIds?: string[];
  expiresIn?: number;
}

export interface IPassengerTripSearchQuery {
  from: string;
  to: string;
  date: string;
}

export const getUpcomingTrips = async (): Promise<IPassengerTrip[]> => {
  const response = await passengerApi.get<IApiResponse<IPassengerTrip[]>>(
    `/${USER_BASE_ROUTE}/trips`,
  );

  return response.data.data;
};

export const searchPassengerTrips = async (
  query: IPassengerTripSearchQuery,
): Promise<IPassengerTrip[]> => {
  const response = await passengerApi.get<IApiResponse<IPassengerTrip[]>>(
    `/${USER_BASE_ROUTE}/trips/search`,
    {
      params: query,
    },
  );

  return response.data.data;
};

export const getPassengerTripById = async (
  tripId: string,
): Promise<IPassengerTrip> => {
  const response = await passengerApi.get<IApiResponse<IPassengerTrip>>(
    `/${USER_BASE_ROUTE}/trips/${tripId}`,
  );

  return response.data.data;
};

export const lockPassengerSeats = async (
  tripId: string,
  seatIds: string[],
): Promise<ISeatLockResponse> => {
  const response = await passengerApi.post<ISeatLockResponse>(
    `/${USER_BASE_ROUTE}/trips/${tripId}/seat-locks`,
    { seatIds },
  );

  return response.data;
};

export const releasePassengerSeats = async (
  tripId: string,
  seatIds: string[],
): Promise<ISeatLockResponse> => {
  const response = await passengerApi.delete<ISeatLockResponse>(
    `/${USER_BASE_ROUTE}/trips/${tripId}/seat-locks`,
    {
      data: { seatIds },
    },
  );

  return response.data;
};

export const createPassengerBooking = async (
  tripId: string,
  seatIds: string[],
  boardingPointPlaceId: string,
  droppingPointPlaceId: string,
): Promise<IPassengerBooking> => {
  const response = await passengerApi.post<IApiResponse<IPassengerBooking>>(
    `/${USER_BASE_ROUTE}/trips/${tripId}/bookings`,
    {
      seatIds,
      boardingPointPlaceId,
      droppingPointPlaceId,
    },
  );

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Unable to create booking");
  }

  return response.data.data;
};

export const createPassengerPaymentOrder = async (
  bookingId: string,
): Promise<IPaymentOrderData> => {
  const response = await passengerApi.post<IApiResponse<IPaymentOrderData>>(
    `/${USER_BASE_ROUTE}/payments/create-order/${bookingId}`,
  );

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Failed to create payment order");
  }

  return response.data.data;
};

export const verifyPassengerPayment = async (
  paymentData: IPaymentVerificationData,
): Promise<IPassengerBooking> => {
  const response = await passengerApi.post<IApiResponse<IPassengerBooking>>(
    `/${USER_BASE_ROUTE}/payments/verify`,
    paymentData,
  );

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Payment verification failed");
  }

  return response.data.data;
};

export const getPassengerBookingById = async (
  bookingId: string,
): Promise<IPassengerBooking> => {
  const response = await passengerApi.get<IApiResponse<IPassengerBooking>>(
    `/${USER_BASE_ROUTE}/bookings/${bookingId}`,
  );

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Unable to fetch booking");
  }

  return response.data.data;
};

export const getPassengerBookings = async (): Promise<
  IPassengerBookingListItem[]
> => {
  const response = await passengerApi.get<
    IApiResponse<IPassengerBookingListItem[]>
  >(`/${USER_BASE_ROUTE}/bookings`);

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Unable to fetch bookings");
  }

  return response.data.data;
};

export const cancelPassengerBooking = async (
  bookingId: string,
  cancellationReason: string,
): Promise<IPassengerBooking> => {
  const response = await passengerApi.patch<IApiResponse<IPassengerBooking>>(
    `/${USER_BASE_ROUTE}/bookings/${bookingId}/cancel`,
    {
      cancellationReason,
    },
  );

  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Unable to cancel booking");
  }

  return response.data.data;
};
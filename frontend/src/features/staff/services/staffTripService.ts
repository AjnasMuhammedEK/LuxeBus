
import { staffApi } from "@/services/staffApi";
import { STAFF_BASE_ROUTE } from "@/constants/apiRoutes";

import type {
  IStaffTrip,
  IStaffTripListQuery,
  IStaffTripListResponse,
  IStaffBooking,
  StaffTripStatus,
} from "@/types/staffTrip.types";

export const getAssignedTrips = async (
  params: IStaffTripListQuery,
): Promise<IStaffTripListResponse> => {
  const response = await staffApi.get(
    `/${STAFF_BASE_ROUTE}/trips`,
    { params },
  );

  return response.data.data;
};

export const getStaffTripById = async (
  tripId: string,
): Promise<IStaffTrip> => {
  const response = await staffApi.get(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}`,
  );

  return response.data.data;
};

export const getStaffTripBookings = async (
  tripId: string,
): Promise<IStaffBooking[]> => {
  const response = await staffApi.get(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/bookings`,
  );

  return response.data.data;
};

export const verifyPassenger = async (
  tripId: string,
  bookingReference: string,
): Promise<IStaffBooking> => {
  const response = await staffApi.post(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/verify-passenger`,
    { bookingReference },
  );

  return response.data.data;
};

export const getStaffBookingDetails = async (
  tripId: string,
  bookingId: string,
): Promise<IStaffBooking> => {
  const response = await staffApi.get(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/bookings/${bookingId}`,
  );

  return response.data.data;
};

export const updateBoardingStatus = async (
  tripId: string,
  bookingId: string,
): Promise<IStaffBooking> => {
  const response = await staffApi.patch(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/bookings/${bookingId}/boarding`,
  );

  return response.data.data;
};

export const updateStaffTripStatus = async (
  tripId: string,
  status: Extract<StaffTripStatus, "STARTED" | "COMPLETED">,
): Promise<IStaffTrip> => {
  const response = await staffApi.patch(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/status`,
    { status },
  );

  return response.data.data;
};

export const completeJourney = async (
  tripId: string,
): Promise<IStaffTrip> => {
  const response = await staffApi.patch(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/complete`,
  );

  return response.data.data;
};

export const scanStaffPassengerQr = async (
  tripId: string,
  qrToken: string,
): Promise<IStaffBooking> => {
  const response = await staffApi.post(
    `/${STAFF_BASE_ROUTE}/trips/${tripId}/scan-qr`,
    { qrToken },
  );

  return response.data.data;
};

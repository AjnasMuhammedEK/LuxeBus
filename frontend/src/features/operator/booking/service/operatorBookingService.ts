
import { opperatorApi } from "@/services/operatorApi";
import { OPERATOR_BASE_ROUTE } from "@/constants/apiRoutes";

import type { IOperatorBookingQuery } from "@/types/operatorBooking.types";

export const getOperatorBookings = async (
  params: IOperatorBookingQuery,
) => {
  const response = await opperatorApi.get(
    `/${OPERATOR_BASE_ROUTE}/bookings`,
    { params },
  );

  return response.data;
};

export const getOperatorBookingDetails = async (
  bookingId: string,
) => {
  const response = await opperatorApi.get(
    `/${OPERATOR_BASE_ROUTE}/bookings/${bookingId}`,
  );

  return response.data;
};

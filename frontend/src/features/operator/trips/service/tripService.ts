
import { opperatorApi } from "@/services/operatorApi";
import { OPERATOR_BASE_ROUTE } from "@/constants/apiRoutes";

import type {
  ITripListQuery,
  IUpdateTripDTO,
  IUpdateTripStatusDTO,
} from "@/types/trip.types";

const BASE_URL = `/${OPERATOR_BASE_ROUTE}`;

export const getTrips = async (params: ITripListQuery) => {
  const { data } = await opperatorApi.get(`${BASE_URL}/getTrips`, {
    params,
  });

  return data;
};

export const getTripById = async (tripId: string) => {
  const { data } = await opperatorApi.get(
    `${BASE_URL}/getTrip/${tripId}`,
  );

  return data;
};

export const getTripBookings = async (tripId: string) => {
  const { data } = await opperatorApi.get(
    `${BASE_URL}/getTrip/${tripId}/passengers`,
  );

  return data;
};

export const updateTripStatus = async (
  tripId: string,
  payload: IUpdateTripStatusDTO,
) => {
  const { data } = await opperatorApi.patch(
    `${BASE_URL}/updateTripStatus/${tripId}`,
    payload,
  );

  return data;
};

export const updateTrip = async (
  tripId: string,
  payload: IUpdateTripDTO,
) => {
  const { data } = await opperatorApi.patch(
    `${BASE_URL}/updateTrip/${tripId}`,
    payload,
  );

  return data;
};

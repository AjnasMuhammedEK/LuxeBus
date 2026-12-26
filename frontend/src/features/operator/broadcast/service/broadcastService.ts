import { opperatorApi } from "@/services/operatorApi";
import { OPERATOR_BASE_ROUTE } from "@/constants/apiRoutes";

import type {
  ISendBroadcastDTO,
} from "@/types/broadcast.types";

const BASE_URL = `/${OPERATOR_BASE_ROUTE}`;

export const sendBroadcastMessage = async (
  payload: ISendBroadcastDTO,
) => {
  const { data } = await opperatorApi.post(
    `${BASE_URL}/broadcast/send`,
    payload,
  );

  return data;
};

export const getTripBroadcastMessages = async (
  tripId: string,
) => {
  const { data } = await opperatorApi.get(
    `${BASE_URL}/broadcast/trips/${tripId}/messages`,
  );

  return data;
};
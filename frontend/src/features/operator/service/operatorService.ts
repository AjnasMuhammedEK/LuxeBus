import { opperatorApi } from "@/services/operatorApi";
import { OPERATOR_BASE_ROUTE } from "@/constants/apiRoutes";
import type { IOperatorNotification } from "@/types/operatorNotification.types";

export const operatorResubmit = async (data: FormData) => {
    const response = await opperatorApi.patch(`/${OPERATOR_BASE_ROUTE}/resubmitOperator`, data)
    return response.data
}


export const getOperatorNotifications = async (): Promise<
  IOperatorNotification[]
> => {
  const response = await opperatorApi.get(
    `/${OPERATOR_BASE_ROUTE}/notifications`,
  );

  return response.data.data;
};

export const markOperatorNotificationAsRead = async (
  notificationId: string,
): Promise<IOperatorNotification> => {
  const response = await opperatorApi.patch(
    `/${OPERATOR_BASE_ROUTE}/notifications/${notificationId}/read`,
  );

  return response.data.data;
};

export const markAllOperatorNotificationsAsRead = async (): Promise<void> => {
  await opperatorApi.patch(
    `/${OPERATOR_BASE_ROUTE}/notifications/read-all`,
  );
};

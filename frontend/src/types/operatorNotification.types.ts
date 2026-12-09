
export interface IOperatorNotification {
  _id: string;
  operatorId: string;
  bookingId: string;
  type: "NEW_BOOKING";
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

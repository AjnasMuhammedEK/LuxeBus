export type BroadcastMessageType =
  | "GENERAL"
  | "DELAY"
  | "CANCELLATION"
  | "BOARDING"
  | "OTHER";

export interface IBroadcastMessage {
  _id: string;
  operatorId: string;
  tripId: string;
  recipientIds: string[];
  title: string;
  message: string;
  type: BroadcastMessageType;
  createdAt: string;
  updatedAt: string;
}

export interface ISendBroadcastDTO {
  tripId: string;
  title: string;
  message: string;
  type: BroadcastMessageType;
}
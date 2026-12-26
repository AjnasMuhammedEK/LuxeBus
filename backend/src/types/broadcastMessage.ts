import { Types } from "mongoose";

export type BroadcastMessageType =
  | "GENERAL"
  | "DELAY"
  | "CANCELLATION"
  | "BOARDING"
  | "OTHER";

export interface IBroadcastMessage {
  _id?: Types.ObjectId;
  operatorId: Types.ObjectId;
  tripId: Types.ObjectId;
  recipientIds: Types.ObjectId[];
  title: string;
  message: string;
  type: BroadcastMessageType;
  createdAt?: Date;
  updatedAt?: Date;
}

import type {
  IBroadcastMessage,
  BroadcastMessageType,
} from "../../../../types/broadcastMessage";

export interface IBroadcastService {
  sendBroadcastMessage(
    operatorId: string,
    tripId: string,
    title: string,
    message: string,
    type: BroadcastMessageType,
  ): Promise<IBroadcastMessage>;

  getPassengerBroadcastMessages(
    passengerId: string,
  ): Promise<IBroadcastMessage[]>;

  getTripBroadcastMessages(
  operatorId: string,
  tripId: string,
): Promise<IBroadcastMessage[]>;

getPassengerBroadcastMessagesByTrip(
  passengerId: string,
  tripId: string
): Promise<IBroadcastMessage[]>;
}

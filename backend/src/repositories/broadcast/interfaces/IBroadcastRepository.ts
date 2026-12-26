import type { IBroadcastMessage } from "../../../types/broadcastMessage";  
import type { HydratedDocument } from "mongoose";

export interface IBroadcastRepository {
  createBroadcastMessage(
    data: Partial<IBroadcastMessage>,
  ): Promise<HydratedDocument<IBroadcastMessage>>;

  findMessagesByPassenger(
    passengerId: string,
  ): Promise<IBroadcastMessage[]>;
  findMessagesByTrip(
  operatorId: string,
  tripId: string,
): Promise<IBroadcastMessage[]>;

findMessagesByPassengerAndTrip(
  passengerId: string,
  tripId: string
): Promise<IBroadcastMessage[]>;
}

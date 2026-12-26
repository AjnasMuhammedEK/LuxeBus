import { injectable } from "inversify";
import { Types } from "mongoose";

import { BaseRepositary } from "../../BaseRepository";
import { BroadcastMessage } from "../../../models/BroadcastMessage";

import type { IBroadcastMessage } from "../../../types/broadcastMessage";
import type { IBroadcastRepository } from "../interfaces/IBroadcastRepository";

@injectable()
export class BroadcastRepository
  extends BaseRepositary<IBroadcastMessage>
  implements IBroadcastRepository
{
  constructor() {
    super(BroadcastMessage);
  }

  async createBroadcastMessage(data: Partial<IBroadcastMessage>) {
    return await this.create(data);
  }

  async findMessagesByPassenger(
    passengerId: string,
  ): Promise<IBroadcastMessage[]> {
    if (!Types.ObjectId.isValid(passengerId)) {
      return [];
    }

    return await this.model
      .find({
        recipientIds: new Types.ObjectId(passengerId),
      })
      .sort({ createdAt: -1 })
      .lean<IBroadcastMessage[]>()
      .exec();
  }

  async findMessagesByTrip(
    operatorId: string,
    tripId: string,
  ): Promise<IBroadcastMessage[]> {
    if (
      !Types.ObjectId.isValid(operatorId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      return [];
    }

    return await this.model
      .find({
        operatorId: new Types.ObjectId(operatorId),
        tripId: new Types.ObjectId(tripId),
      })
      .sort({ createdAt: -1 })
      .lean<IBroadcastMessage[]>()
      .exec();
  }

  async findMessagesByPassengerAndTrip(
    passengerId: string,
    tripId: string,
  ): Promise<IBroadcastMessage[]> {
    if (
      !Types.ObjectId.isValid(passengerId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      return [];
    }

    return await this.model
      .find({
        recipientIds: new Types.ObjectId(passengerId),
        tripId: new Types.ObjectId(tripId),
      })
      .sort({ createdAt: -1 })
      .lean<IBroadcastMessage[]>()
      .exec();
  }
}

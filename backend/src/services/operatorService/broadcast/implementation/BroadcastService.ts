import { inject, injectable } from "inversify";
import { Types } from "mongoose";

import { TYPES } from "../../../../DI/types";

import type {
  IBroadcastMessage,
  BroadcastMessageType,
} from "../../../../types/broadcastMessage";
import type { IBroadcastRepository } from "../../../../repositories/broadcast/interfaces/IBroadcastRepository";
import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";
import type { ITripRepository } from "../../../../repositories/trip/interfaces/ITripRepository";
import type { IBroadcastService } from "../interfaces/IBroadcastService";

import { getIO } from "../../../../socket/socket";

const BROADCAST_TYPES: BroadcastMessageType[] = [
  "GENERAL",
  "DELAY",
  "CANCELLATION",
  "BOARDING",
  "OTHER",
];

@injectable()
export class BroadcastService implements IBroadcastService {
  constructor(
    @inject(TYPES.BroadcastRepository)
    private _broadcastRepository: IBroadcastRepository,

    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,

    @inject(TYPES.TripRepository)
    private _tripRepository: ITripRepository,
  ) {}

  async sendBroadcastMessage(
    operatorId: string,
    tripId: string,
    title: string,
    message: string,
    type: BroadcastMessageType,
  ): Promise<IBroadcastMessage> {
    if (
      !Types.ObjectId.isValid(operatorId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      throw new Error("Invalid operator or trip ID");
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();

    if (!trimmedTitle || !trimmedMessage) {
      throw new Error("Title and message are required");
    }

    if (!BROADCAST_TYPES.includes(type)) {
      throw new Error("Invalid broadcast message type");
    }

    const trip = await this._tripRepository.findTripById(
      tripId,
      new Types.ObjectId(operatorId),
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    const passengerIds = await this._bookingRepository.findPassengerIdsByTrip(
      tripId,
      operatorId,
    );

    if (passengerIds.length === 0) {
      throw new Error("No eligible passengers found for this trip");
    }

    const broadcastMessage =
      await this._broadcastRepository.createBroadcastMessage({
        operatorId: new Types.ObjectId(operatorId),
        tripId: new Types.ObjectId(tripId),
        recipientIds: passengerIds.map(
          (passengerId) => new Types.ObjectId(passengerId),
        ),
        title: trimmedTitle,
        message: trimmedMessage,
        type,
      });

    const messageData = broadcastMessage.toObject();

    const io = getIO();

    for (const passengerId of passengerIds) {
      io.to(`passenger:${passengerId}`).emit("broadcast:new", messageData);
    }

    return messageData;
  }

  async getPassengerBroadcastMessages(
    passengerId: string,
  ): Promise<IBroadcastMessage[]> {
    if (!Types.ObjectId.isValid(passengerId)) {
      throw new Error("Invalid passenger ID");
    }

    return this._broadcastRepository.findMessagesByPassenger(passengerId);
  }

  async getTripBroadcastMessages(
    operatorId: string,
    tripId: string,
  ): Promise<IBroadcastMessage[]> {
    if (
      !Types.ObjectId.isValid(operatorId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      throw new Error("Invalid operator or trip ID");
    }

    const trip = await this._tripRepository.findTripById(
      tripId,
      new Types.ObjectId(operatorId),
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    return this._broadcastRepository.findMessagesByTrip(operatorId, tripId);
  }

  async getPassengerBroadcastMessagesByTrip(
    passengerId: string,
    tripId: string,
  ): Promise<IBroadcastMessage[]> {
    if (
      !Types.ObjectId.isValid(passengerId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      throw new Error("Invalid passenger or trip ID");
    }

    return this._broadcastRepository.findMessagesByPassengerAndTrip(
      passengerId,
      tripId,
    );
  }
}

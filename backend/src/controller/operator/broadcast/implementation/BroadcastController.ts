
import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";
import { HttpStatus } from "../../../../constants/httpStatusCodes";
import { createResponse } from "../../../../helper/responseHelper";
import logger from "../../../../config/logger";

import type { IBroadcastService } from "../../../../services/operatorService/broadcast/interfaces/IBroadcastService";
import type { IBroadcastController } from "../interfaces/IBroadcastController";
import type { BroadcastMessageType } from "../../../../types/broadcastMessage";

@injectable()
export class BroadcastController implements IBroadcastController {
  constructor(
    @inject(TYPES.BroadcastService)
    private _broadcastService: IBroadcastService,
  ) {}

  sendBroadcastMessage = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized access", null),
        );
        return;
      }

      const { tripId, title, message, type } = req.body;

      if (
        typeof tripId !== "string" ||
        typeof title !== "string" ||
        typeof message !== "string"
      ) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid broadcast details", null),
        );
        return;
      }

      const broadcastMessage =
        await this._broadcastService.sendBroadcastMessage(
          operatorId,
          tripId,
          title,
          message,
          (type ?? "GENERAL") as BroadcastMessageType,
        );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Broadcast message sent successfully",
          broadcastMessage,
        ),
      );
    } catch (error) {
      logger.error("Error sending broadcast message", error);
      next(error);
    }
  };

  getPassengerBroadcastMessages = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const passengerId = req.user?.id;

      if (!passengerId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized access", null),
        );
        return;
      }

      const messages =
        await this._broadcastService.getPassengerBroadcastMessages(
          passengerId,
        );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Broadcast messages fetched successfully",
          messages,
        ),
      );
    } catch (error) {
      logger.error("Error fetching passenger broadcast messages", error);
      next(error);
    }
  };

  getTripBroadcastMessages = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;
      const tripId = req.params.tripId;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized access", null),
        );
        return;
      }

      if (typeof tripId !== "string") {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip ID", null),
        );
        return;
      }

      const messages =
        await this._broadcastService.getTripBroadcastMessages(
          operatorId,
          tripId,
        );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Trip broadcast messages fetched successfully",
          messages,
        ),
      );
    } catch (error) {
      logger.error("Error fetching trip broadcast messages", error);
      next(error);
    }
  };

  getPassengerTripBroadcastMessages = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const passengerId = req.user?.id;
      const tripId = req.params.tripId;

      if (!passengerId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized access", null),
        );
        return;
      }

      if (typeof tripId !== "string") {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip ID", null),
        );
        return;
      }

      const messages =
        await this._broadcastService.getPassengerBroadcastMessagesByTrip(
          passengerId,
          tripId,
        );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Trip broadcast messages fetched successfully",
          messages,
        ),
      );
    } catch (error) {
      logger.error(
        "Error fetching passenger trip broadcast messages",
        error,
      );
      next(error);
    }
  };
}

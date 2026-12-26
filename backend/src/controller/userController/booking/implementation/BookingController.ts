import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";
import { TYPES } from "../../../../DI/types";
import type { IBookingService } from "../../../../services/userService/booking/interfaces/IBookingService";
import type { IBookingController } from "../interfaces/IBookingController";
import { createResponse } from "../../../../helper/responseHelper";
import logger from "../../../../config/logger";

@injectable()
export class BookingController implements IBookingController {
  constructor(
    @inject(TYPES.BookingService)
    private _bookingService: IBookingService,
  ) {}

  createBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const tripId = req.params.tripId;
      const passengerId = req.user?.id;

      const seatIds = req.body?.seatIds;
      const boardingPointPlaceId =
        req.body?.boardingPointPlaceId;
      const droppingPointPlaceId =
        req.body?.droppingPointPlaceId;

      if (typeof tripId !== "string" || !passengerId) {
        res
          .status(400)
          .json(createResponse(false, "Invalid request", null));
        return;
      }

      if (!Array.isArray(seatIds)) {
        res
          .status(400)
          .json(
            createResponse(false, "Seat IDs must be an array", null),
          );
        return;
      }

      if (
        typeof boardingPointPlaceId !== "string" ||
        !boardingPointPlaceId.trim() ||
        typeof droppingPointPlaceId !== "string" ||
        !droppingPointPlaceId.trim()
      ) {
        res
          .status(400)
          .json(
            createResponse(
              false,
              "Please select valid boarding and dropping points",
              null,
            ),
          );
        return;
      }

      const result = await this._bookingService.createBooking(
        tripId,
        passengerId,
        seatIds,
        boardingPointPlaceId,
        droppingPointPlaceId,
      );

      res.status(result.statusCode).json(
        createResponse(
          result.success,
          result.message,
          result.booking ?? null,
        ),
      );
    } catch (error) {
      logger.error("Error creating passenger booking", error);
      next(error);
    }
  };

  getBookingById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const bookingId = req.params.bookingId;
      const passengerId = req.user?.id;

      if (typeof bookingId !== "string" || !passengerId) {
        res
          .status(400)
          .json(createResponse(false, "Invalid request", null));
        return;
      }

      const result = await this._bookingService.getBookingByPassenger(
        bookingId,
        passengerId,
      );

      res.status(result.statusCode).json(
        createResponse(
          result.success,
          result.message,
          result.booking ?? null,
        ),
      );
    } catch (error) {
      logger.error("Error fetching passenger booking", error);
      next(error);
    }
  };

  getBookings = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const passengerId = req.user?.id;

      if (!passengerId) {
        res
          .status(400)
          .json(createResponse(false, "Invalid request", null));
        return;
      }

      const result =
        await this._bookingService.getBookingsByPassenger(passengerId);

      res.status(result.statusCode).json(
        createResponse(
          result.success,
          result.message,
          result.bookings ?? [],
        ),
      );
    } catch (error) {
      logger.error("Error fetching passenger bookings", error);
      next(error);
    }
  };

  
cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const bookingId = req.params.bookingId;
    const passengerId = req.user?.id;
    const cancellationReason = req.body?.cancellationReason;

    if (typeof bookingId !== "string" || !passengerId) {
      res
        .status(400)
        .json(createResponse(false, "Invalid request", null));
      return;
    }

    if (typeof cancellationReason !== "string") {
      res
        .status(400)
        .json(
          createResponse(
            false,
            "Please provide a cancellation reason",
            null,
          ),
        );
      return;
    }

    const result = await this._bookingService.cancelBooking(
      bookingId,
      passengerId,
      cancellationReason,
    );

    res.status(result.statusCode).json(
      createResponse(
        result.success,
        result.message,
        result.booking ?? null,
      ),
    );
  } catch (error) {
    logger.error("Error cancelling passenger booking", error);
    next(error);
  }
};

}

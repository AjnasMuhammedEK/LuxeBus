
import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";
import type { ITripController } from "../interfaces/ITripController";
import type { ITripService } from "../../../../services/operatorService/trip/interfaces/ITripService";

import { HttpStatus } from "../../../../constants/httpStatusCodes";
import { createResponse } from "../../../../helper/responseHelper";
import logger from "../../../../config/logger";

import type {
  ITripListQuery,
  IUpdateTripDTO,
  TripStatus,
} from "../../../../types/trip";

@injectable()
export class TripController implements ITripController {
  constructor(
    @inject(TYPES.TripService)
    private _tripService: ITripService,
  ) {}

  getTrips = async (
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

      const {
        page = "1",
        limit = "10",
        search = "",
        startDate,
        endDate,
        routeId,
        busId,
        status,
      } = req.query;

      const query: ITripListQuery = {
        page: Number(page),
        limit: Number(limit),
      };

      if (search !== undefined) {
        if (typeof search !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid search parameter", null),
          );
          return;
        }

        query.search = search;
      }

      if (startDate !== undefined) {
        if (typeof startDate !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid start date parameter", null),
          );
          return;
        }

        query.startDate = startDate;
      }

      if (endDate !== undefined) {
        if (typeof endDate !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid end date parameter", null),
          );
          return;
        }

        query.endDate = endDate;
      }

      if (routeId !== undefined) {
        if (typeof routeId !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid route ID parameter", null),
          );
          return;
        }

        query.routeId = routeId;
      }

      if (busId !== undefined) {
        if (typeof busId !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid bus ID parameter", null),
          );
          return;
        }

        query.busId = busId;
      }

      if (status !== undefined) {
        if (typeof status !== "string") {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid trip status parameter", null),
          );
          return;
        }

        const allowedStatuses: TripStatus[] = [
          "SCHEDULED",
          "STARTED",
          "COMPLETED",
          "CANCELLED",
        ];

        if (!allowedStatuses.includes(status as TripStatus)) {
          res.status(HttpStatus.BAD_REQUEST).json(
            createResponse(false, "Invalid trip status", null),
          );
          return;
        }

        query.status = status as TripStatus;
      }

      if (
        !Number.isInteger(query.page) ||
        query.page < 1 ||
        !Number.isInteger(query.limit) ||
        query.limit < 1
      ) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid pagination parameters", null),
        );
        return;
      }

      const trips = await this._tripService.getTrips(
        operatorId,
        query,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trips retrieved successfully", trips),
      );
    } catch (error) {
      logger.error("Error fetching trips", error);
      next(error);
    }
  };

  getTripById = async (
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

      const tripId = req.params.tripId;

      if (typeof tripId !== "string" || !tripId.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip ID", null),
        );
        return;
      }

      const trip = await this._tripService.getTripById(
        tripId,
        operatorId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trip details fetched successfully", trip),
      );
    } catch (error) {
      logger.error("Error fetching trip details", error);
      next(error);
    }
  };

  updateTripStatus = async (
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

      const tripId = req.params.tripId;

      if (typeof tripId !== "string" || !tripId.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip ID", null),
        );
        return;
      }

      if (!req.body || typeof req.body.status !== "string") {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Trip status is required", null),
        );
        return;
      }

      const allowedStatuses: TripStatus[] = [
        "SCHEDULED",
        "STARTED",
        "COMPLETED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(req.body.status as TripStatus)) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip status", null),
        );
        return;
      }

      const updatedTrip = await this._tripService.updateTripStatus(
        tripId,
        operatorId,
        req.body.status as TripStatus,
      );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Trip status updated successfully",
          updatedTrip,
        ),
      );
    } catch (error) {
      logger.error("Error updating trip status", error);
      next(error);
    }
  };

  updateTrip = async (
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

      const tripId = req.params.tripId;

      if (typeof tripId !== "string" || !tripId.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip ID", null),
        );
        return;
      }

      const {
        busId,
        driverId,
        conductorId,
        departureTime,
        arrivalTime,
        ticketPrice,
      } = req.body ?? {};

      const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

      if (
        typeof busId !== "string" ||
        !busId.trim() ||
        typeof driverId !== "string" ||
        !driverId.trim() ||
        typeof conductorId !== "string" ||
        !conductorId.trim() ||
        typeof departureTime !== "string" ||
        !timePattern.test(departureTime) ||
        typeof arrivalTime !== "string" ||
        !timePattern.test(arrivalTime) ||
        typeof ticketPrice !== "number" ||
        !Number.isFinite(ticketPrice) ||
        ticketPrice <= 0
      ) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid trip update details", null),
        );
        return;
      }

      const payload: IUpdateTripDTO = {
        busId,
        driverId,
        conductorId,
        departureTime,
        arrivalTime,
        ticketPrice,
      };

      const updatedTrip = await this._tripService.updateTrip(
        tripId,
        operatorId,
        payload,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trip updated successfully", updatedTrip),
      );
    } catch (error) {
      logger.error("Error updating trip", error);
      next(error);
    }
  };

  getTripBookings = async (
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

    const tripId = req.params.tripId;

    if (
      typeof tripId !== "string" ||
      !tripId.trim()
    ) {
      res.status(HttpStatus.BAD_REQUEST).json(
        createResponse(false, "Invalid trip ID", null),
      );
      return;
    }

    const bookings = await this._tripService.getTripBookings(
      tripId,
      operatorId,
    );

    res.status(HttpStatus.OK).json(
      createResponse(
        true,
        "Trip passengers fetched successfully",
        bookings,
      ),
    );
  } catch (error) {
    logger.error("Error fetching trip passengers", error);
    next(error);
  }
};
}

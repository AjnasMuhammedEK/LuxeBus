
import { inject, injectable } from "inversify";
import { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../DI/types";

import { IStaffTripController } from "../interfaces/IStaffTripController";
import { IStaffTripService } from "../../../services/staff/interfaces/IStaffTripService";

import { HttpStatus } from "../../../constants/httpStatusCodes";
import { createResponse } from "../../../helper/responseHelper";

import type { TripStatus } from "../../../types/trip";

@injectable()
export class StaffTripController implements IStaffTripController {
  constructor(
    @inject(TYPES.StaffTripService)
    private _staffTripService: IStaffTripService,
  ) {}

  getAssignedTrips = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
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

      const response = await this._staffTripService.getAssignedTrips(
        staffId,
        {
          page: Number(page),
          limit: Number(limit),
          search: String(search),
          startDate: startDate as string,
          endDate: endDate as string,
          routeId: routeId as string,
          busId: busId as string,
          status: status as TripStatus,
        },
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Assigned trips fetched successfully", response),
      );
    } catch (error) {
      next(error);
    }
  };

  getTripById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const trip = await this._staffTripService.getTripById(
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trip details fetched successfully", trip),
      );
    } catch (error) {
      next(error);
    }
  };

  getTripBookings = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const bookings = await this._staffTripService.getTripBookings(
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trip bookings fetched successfully", bookings),
      );
    } catch (error) {
      next(error);
    }
  };

  getBookingDetails = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);
      const bookingId = String(req.params.bookingId);

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const booking = await this._staffTripService.getBookingDetails(
        bookingId,
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Booking details fetched successfully", booking),
      );
    } catch (error) {
      next(error);
    }
  };

  verifyPassenger = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);
      const { bookingReference } = req.body;

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const booking = await this._staffTripService.verifyPassenger(
        bookingReference,
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Passenger verified successfully", booking),
      );
    } catch (error) {
      next(error);
    }
  };

  updateBoardingStatus = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);
      const bookingId = String(req.params.bookingId);

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const booking = await this._staffTripService.updateBoardingStatus(
        bookingId,
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(
          true,
          "Passenger boarding status updated successfully",
          booking,
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  updateTripStatus = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);
      const { status } = req.body;

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      if (status !== "STARTED" && status !== "COMPLETED") {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(
            false,
            "Staff can only start or complete a trip",
            null,
          ),
        );
        return;
      }

      const trip = await this._staffTripService.updateTripStatus(
        tripId,
        staffId,
        status as TripStatus,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Trip status updated successfully", trip),
      );
    } catch (error) {
      next(error);
    }
  };

  completeJourney = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const trip = await this._staffTripService.completeJourney(
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Journey completed successfully", trip),
      );
    } catch (error) {
      next(error);
    }
  };

  scanQrToken = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const staffId = req.user?.id;
      const tripId = String(req.params.tripId);
      const { qrToken } = req.body;

      if (!staffId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Staff ID not found", null),
        );
        return;
      }

      const booking = await this._staffTripService.scanQrToken(
        qrToken,
        tripId,
        staffId,
      );

      res.status(HttpStatus.OK).json(
        createResponse(true, "Passenger verified successfully", booking),
      );
    } catch (error) {
      next(error);
    }
  };
}


import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";
import { HttpStatus } from "../../../../constants/httpStatusCodes";
import { createResponse } from "../../../../helper/responseHelper";

import type { IOperatorBookingService } from "../../../../services/operatorService/booking/interfaces/IOperatorBookingService";
import type { IOperatorBookingController } from "../interfaces/IOperatorBookingController";

@injectable()
export class OperatorBookingController implements IOperatorBookingController {
  constructor(
    @inject(TYPES.OperatorBookingService)
    private _operatorBookingService: IOperatorBookingService,
  ) {}

  getBookings = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const operatorId = req.user?.id;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Operator ID not found", null),
        );
        return;
      }

      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 10;
      const search = req.query.search as string | undefined;
      const tripId = req.query.tripId as string | undefined;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      const result = await this._operatorBookingService.getBookingsByOperator(
        operatorId,
        page,
        limit,
        search,
        tripId,
        startDate,
        endDate,
      );

      res.status(result.statusCode).json(result);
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
      const operatorId = req.user?.id;
      const bookingId = req.params.bookingId;

      if (!operatorId) {
        res.status(HttpStatus.UNAUTHORIZED).json(
          createResponse(false, "Unauthorized: Operator ID not found", null),
        );
        return;
      }

      if (typeof bookingId !== "string" || !bookingId) {
        res.status(HttpStatus.BAD_REQUEST).json(
          createResponse(false, "Invalid booking ID", null),
        );
        return;
      }

      const result =
        await this._operatorBookingService.getBookingDetailsByOperator(
          bookingId,
          operatorId,
        );

      res.status(result.statusCode).json(result);
    } catch (error) {
      next(error);
    }
  };
}

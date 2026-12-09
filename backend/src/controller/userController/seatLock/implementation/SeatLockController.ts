import { inject, injectable } from "inversify";

import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";

import type { ISeatLockService } from "../../../../services/userService/seatLock/interfaces/ISeatLockService";

import type { ISeatLockController } from "../interfaces/ISeatLockController";

@injectable()
export class SeatLockController implements ISeatLockController {
  constructor(
    @inject(TYPES.SeatLockService)
    private _seatLockService: ISeatLockService,
  ) {}

  lockSeats = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { tripId } = req.params;
      const { seatIds } = req.body;
      const userId = req.user?.id;

      if (typeof tripId !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid trip ID",
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!Array.isArray(seatIds)) {
        res.status(400).json({
          success: false,
          message: "Seat IDs must be an array",
        });
        return;
      }

      const result = await this._seatLockService.lockSeats(
        tripId,
        userId,
        seatIds,
      );

      res.status(result.statusCode).json(result);
    } catch (error) {
      next(error);
    }
  };

  releaseSeats = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { tripId } = req.params;
      const { seatIds } = req.body;
      const userId = req.user?.id;

      if (typeof tripId !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid trip ID",
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!Array.isArray(seatIds)) {
        res.status(400).json({
          success: false,
          message: "Seat IDs must be an array",
        });
        return;
      }

      const result = await this._seatLockService.releaseSeats(
        tripId,
        userId,
        seatIds,
      );

      res.status(result.statusCode).json(result);
    } catch (error) {
      next(error);
    }
  };
}
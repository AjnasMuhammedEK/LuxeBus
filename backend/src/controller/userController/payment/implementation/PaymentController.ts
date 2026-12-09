
import { inject, injectable } from "inversify";
import type { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../../DI/types";

import type { IPaymentService } from "../../../../services/userService/payment/interfaces/IPaymentService";

 
import type { IPaymentController } from "../interface/IPaymentController";

import { createResponse } from "../../../../helper/responseHelper";
import logger from "../../../../config/logger";

@injectable()
export class PaymentController implements IPaymentController {
  constructor(
    @inject(TYPES.PaymentService)
    private _paymentService: IPaymentService,

 
  ) {}

  createPaymentOrder = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const bookingId = req.params.bookingId;
      const passengerId = req.user?.id;

      if (typeof bookingId !== "string" || !passengerId) {
        res.status(400).json(
          createResponse(false, "Invalid request", null),
        );
        return;
      }

      const result = await this._paymentService.createPaymentOrder(
        bookingId,
        passengerId,
      );

      res.status(result.statusCode).json(
        createResponse(
          result.success,
          result.message,
          result.data ?? null,
        ),
      );
    } catch (error) {
      logger.error("Error creating Razorpay payment order", error);
      next(error);
    }
  };

  verifyPayment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const passengerId = req.user?.id;

      const {
        bookingId,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      } = req.body ?? {};

      if (
        !passengerId ||
        typeof bookingId !== "string" ||
        typeof razorpay_order_id !== "string" ||
        typeof razorpay_payment_id !== "string" ||
        typeof razorpay_signature !== "string"
      ) {
        res.status(400).json(
          createResponse(false, "Invalid payment verification details", null),
        );
        return;
      }

      const result = await this._paymentService.verifyPayment(
        bookingId,
        passengerId,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      );

      res.status(result.statusCode).json(
        createResponse(
          result.success,
          result.message,
          result.data ?? null,
        ),
      );
    } catch (error) {
      logger.error("Error verifying Razorpay payment", error);
      next(error);
    }
  };

  
}

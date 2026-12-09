
import type { Request, Response, NextFunction } from "express";

export interface IPaymentController {
  createPaymentOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

  verifyPayment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void>;

   
}

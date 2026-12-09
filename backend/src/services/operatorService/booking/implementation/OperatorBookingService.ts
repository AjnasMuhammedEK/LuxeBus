
import { inject, injectable } from "inversify";
import { Types } from "mongoose";

import { TYPES } from "../../../../DI/types";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";

import type {
  IOperatorBookingService,
  IOperatorBookingServiceResult,
} from "../interfaces/IOperatorBookingService";

@injectable()
export class OperatorBookingService implements IOperatorBookingService {
  constructor(
    @inject(TYPES.BookingRepository)
    private _bookingRepository: IBookingRepository,
  ) {}

  async getBookingsByOperator(
    operatorId: string,
    page: number,
    limit: number,
    search?: string,
    tripId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<IOperatorBookingServiceResult> {
    try {
      if (!Types.ObjectId.isValid(operatorId)) {
        return {
          success: false,
          message: "Invalid operator ID",
          statusCode: 400,
        };
      }

      const result =
        await this._bookingRepository.findBookingsByOperator(
          operatorId,
          page,
          limit,
          search,
          tripId,
          startDate,
          endDate,
        );

      return {
        success: true,
        message: "Bookings fetched successfully",
        statusCode: 200,
        bookings: result.bookings,
        total: result.total,
      };
    } catch (error) {
      console.error("Get Operator Bookings Error:", error);

      return {
        success: false,
        message: "Failed to fetch bookings",
        statusCode: 500,
      };
    }
  }

  async getBookingDetailsByOperator(
    bookingId: string,
    operatorId: string,
  ): Promise<IOperatorBookingServiceResult> {
    try {
      if (
        !Types.ObjectId.isValid(bookingId) ||
        !Types.ObjectId.isValid(operatorId)
      ) {
        return {
          success: false,
          message: "Invalid booking or operator ID",
          statusCode: 400,
        };
      }

      const booking =
        await this._bookingRepository.findBookingDetailsByOperator(
          bookingId,
          operatorId,
        );

      if (!booking) {
        return {
          success: false,
          message: "Booking not found",
          statusCode: 404,
        };
      }

      return {
        success: true,
        message: "Booking details fetched successfully",
        statusCode: 200,
        booking,
      };
    } catch (error) {
      console.error("Get Operator Booking Details Error:", error);

      return {
        success: false,
        message: "Failed to fetch booking details",
        statusCode: 500,
      };
    }
  }
}


import { injectable } from "inversify";
import { Types } from "mongoose";
import { randomBytes } from "crypto";

import { Booking } from "../../../models/Booking";
import { User } from "../../../models/User";
import { Trip } from "../../../models/Trip";

import type { IBooking } from "../../../types/booking";

import { BaseRepositary } from "../../BaseRepository";
import type { IBookingRepository } from "../interfaces/IBookingRepository";

@injectable()
export class BookingRepository
  extends BaseRepositary<IBooking>
  implements IBookingRepository
{
  constructor() {
    super(Booking);
  } 

  async createBooking(data: IBooking): Promise<IBooking> {
    const booking = await this.create(data);

    return booking.toObject() as IBooking;
  }

   async findBookingById(bookingId: string): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    const booking = await this.findById(bookingId);
    return booking as unknown as IBooking | null;
  }
 
  async findActivePendingBookings(tripId: string,seatIds: string[],): Promise<IBooking[]> {
    if (!Types.ObjectId.isValid(tripId) || seatIds.length === 0) {
      return [];
    }

    const bookings = await this.findAll({
      tripId: new Types.ObjectId(tripId),
      bookingStatus: "PENDING_PAYMENT",
      paymentStatus: "PENDING",
      expiresAt: { $gt: new Date() },
      "seats.seatId": { $in: seatIds },
    });

    return bookings as unknown as IBooking[];
  }
 
  async updateBooking(bookingId: string,data: Partial<IBooking>,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    return this.model.findOneAndUpdate(
        { _id: new Types.ObjectId(bookingId) },
        { $set: data },
        { new: true, runValidators: true },
      )
      .lean<IBooking>()
      .exec();
  }

 
  async findExpiredPendingBookings(): Promise<IBooking[]> {
    return this.model
      .find({
        bookingStatus: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
        expiresAt: { $lte: new Date() },
      })
      .lean<IBooking[]>()
      .exec();
  }

 
  async expirePendingBooking(bookingId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "PENDING",
          expiresAt: { $lte: new Date() },
        },
        {
          $set: {
            bookingStatus: "EXPIRED",
            ticketStatus: "CANCELLED",
            ticketQrToken: null,
          },
        },
        { new: true, runValidators: true },
      )
      .lean<IBooking>()
      .exec();
  }

 
  async saveRazorpayOrderId(bookingId: string,orderId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "PENDING",
          expiresAt: { $gt: new Date() },
          $or: [
            { "payment.razorpayOrderId": null },
            { "payment.razorpayOrderId": { $exists: false } },
            { "payment.razorpayOrderId": orderId },
          ],
        },
        {
          $set: {
            "payment.razorpayOrderId": orderId,
          },
        },
        { new: true, runValidators: true },
      )
      .lean<IBooking>()
      .exec();
  }

   async confirmBooking(bookingId: string,orderId: string,paymentId: string): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    const bookingObjectId = new Types.ObjectId(bookingId);
    const existingBooking = await this.model
      .findOne({
        _id: bookingObjectId,
        "payment.razorpayOrderId": orderId,
        "payment.razorpayPaymentId": paymentId,
        bookingStatus: "CONFIRMED",
        paymentStatus: "SUCCESS",
        ticketStatus: { $in: ["VALID", "BOARDED"] },
      })
      .select("+ticketQrToken")
      .lean<IBooking>()
      .exec();

    if (existingBooking) {
      return existingBooking;
    }
 
    const ticketQrToken = randomBytes(32).toString("hex");
    const now = new Date();

     const confirmedBooking = await this.model
      .findOneAndUpdate(
        {
          _id: bookingObjectId,
          "payment.razorpayOrderId": orderId,
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "PENDING",
          ticketStatus: "PENDING",
          expiresAt: { $gt: now },
        },
        {
          $set: {
            bookingStatus: "CONFIRMED",
            paymentStatus: "SUCCESS",
            "payment.razorpayPaymentId": paymentId,
            "payment.paidAt": now,
            confirmedAt: now,
            ticketStatus: "VALID",
            ticketQrToken,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        },
      )
      .select("+ticketQrToken")
      .lean<IBooking>()
      .exec();

    if (confirmedBooking) {
      return confirmedBooking;
    }

     return this.model
      .findOne({
        _id: bookingObjectId,
        "payment.razorpayOrderId": orderId,
        "payment.razorpayPaymentId": paymentId,
        bookingStatus: "CONFIRMED",
        paymentStatus: "SUCCESS",
        ticketStatus: { $in: ["VALID", "BOARDED"] },
      })
      .select("+ticketQrToken")
      .lean<IBooking>()
      .exec();
  }

   async markPaymentFailed(bookingId: string,orderId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    return this.model.findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          "payment.razorpayOrderId": orderId,
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "PENDING",
        },
        {
          $set: {
            bookingStatus: "PAYMENT_FAILED",
            paymentStatus: "FAILED",
            ticketStatus: "CANCELLED",
            ticketQrToken: null,
          },
        },
        { new: true, runValidators: true },
      )
      .lean<IBooking>()
      .exec();
  }

   async findBookingByPassenger(bookingId: string,passengerId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId) ||!Types.ObjectId.isValid(passengerId)) {
      return null;
    }

    return this.model.findOne({
        _id: new Types.ObjectId(bookingId),
        passengerId: new Types.ObjectId(passengerId),
        bookingStatus: "CONFIRMED",
        paymentStatus: "SUCCESS",
        ticketStatus: { $in: ["VALID", "BOARDED"] },
      })
      .select("+ticketQrToken")
      .populate("operatorId", "legalEntityName")
      .lean<IBooking>()
      .exec();
  }

   async findBookingsByPassenger(passengerId: string,): Promise<IBooking[]> {
    if (!Types.ObjectId.isValid(passengerId)) {
      return [];
    }

    return this.model.find({
        passengerId: new Types.ObjectId(passengerId),
      })
      .populate("tripId")
      .populate("operatorId", "legalEntityName")
      .populate('seats')
      .sort({ createdAt: -1 })
      .exec();
  }

   async findBookingForCancellation(bookingId: string,passengerId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId) ||!Types.ObjectId.isValid(passengerId)) {
      return null;
    }

    return this.model.findOne({
        _id: new Types.ObjectId(bookingId),
        passengerId: new Types.ObjectId(passengerId),
      })
      .select("+ticketQrToken")
      .lean<IBooking>()
      .exec();
  }

 
   async markRefundInitiating(
  bookingId: string,
  amount: number,
  cancellationReason: string,
): Promise<IBooking | null> {
  if (
    !Types.ObjectId.isValid(bookingId) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    typeof cancellationReason !== "string" ||
    cancellationReason.trim().length < 5 ||
    cancellationReason.trim().length > 500
  ) {
    return null;
  }

  return this.model
    .findOneAndUpdate(
      {
        _id: new Types.ObjectId(bookingId),
        bookingStatus: "CONFIRMED",
        paymentStatus: "SUCCESS",
        ticketStatus: "VALID",
        "payment.razorpayPaymentId": { $type: "string" },
        $or: [
          { "refund.status": "NONE" },
          { "refund.status": "FAILED" },
          { "refund.status": { $exists: false } },
        ],
      },
      {
        $set: {
          cancellationReason: cancellationReason.trim(),
          refund: {
            razorpayRefundId: null,
            status: "INITIATING",
            amount,
            initiatedAt: new Date(),
            processedAt: null,
            failureReason: null,
          },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    )
    .lean<IBooking>()
    .exec();
}

   async markRefundPending(bookingId: string,refundId: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId) ||!refundId.trim()) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          bookingStatus: "CONFIRMED",
          paymentStatus: "SUCCESS",
          ticketStatus: "VALID",
          "refund.status": "INITIATING",
        },
        {
          $set: {
            "refund.razorpayRefundId": refundId,
            "refund.status": "PENDING",
            "refund.failureReason": null,
            bookingStatus: "CANCELLATION_PENDING",
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<IBooking>()
      .exec();
  }

   async markRefundInitiationFailed(bookingId: string,reason: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          bookingStatus: "CONFIRMED",
          paymentStatus: "SUCCESS",
          "refund.status": "INITIATING",
        },
        {
          $set: {
            "refund.status": "FAILED",
            "refund.failureReason": reason.slice(0, 500),
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<IBooking>()
      .exec();
  }

   async markRefundUnknown(bookingId: string,reason: string,refundId?: string,): Promise<IBooking | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }

    const updateFields: Record<string, unknown> = {
      "refund.status": "UNKNOWN",
      "refund.failureReason": reason.slice(0, 500),
      bookingStatus: "CANCELLATION_PENDING",
    };

    if (refundId) {
      updateFields["refund.razorpayRefundId"] = refundId;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          bookingStatus: {
            $in: ["CONFIRMED", "CANCELLATION_PENDING"],
          },
          paymentStatus: "SUCCESS",
          "refund.status": {
            $in: ["INITIATING", "PENDING", "UNKNOWN"],
          },
        },
        {
          $set: updateFields,
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<IBooking>()
      .exec();
  }

   async findBookingByRefundId(refundId: string,): Promise<IBooking | null> {
    if (!refundId?.trim()) {
      return null;
    }

    return this.model
      .findOne({
        "refund.razorpayRefundId": refundId,
      })
      .lean<IBooking>()
      .exec();
  }

   async markRefundProcessed(refundId: string,): Promise<IBooking | null> {
    if (!refundId?.trim()) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          "refund.razorpayRefundId": refundId,
          "refund.status": {
            $in: ["PENDING", "UNKNOWN", "PROCESSED"],
          },
        },
        {
          $set: {
            "refund.status": "PROCESSED",
            "refund.processedAt": new Date(),
            "refund.failureReason": null,
            paymentStatus: "REFUNDED",
            bookingStatus: "CANCELLED",
            ticketStatus: "CANCELLED",
            ticketQrToken: null,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<IBooking>()
      .exec();
  }

   
  async markRefundFailed(refundId: string,reason: string,): Promise<IBooking | null> {
    if (!refundId?.trim()) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          "refund.razorpayRefundId": refundId,
          "refund.status": {
            $in: ["PENDING", "UNKNOWN"],
          },
          bookingStatus: "CANCELLATION_PENDING",
          paymentStatus: "SUCCESS",
        },
        {
          $set: {
            "refund.status": "FAILED",
            "refund.failureReason": reason.slice(0, 500),
            bookingStatus: "CONFIRMED",
            ticketStatus: "VALID",
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean<IBooking>()
      .exec();
  }

   async findBookingsByOperator(
    operatorId: string,
    page: number,
    limit: number,
    search?: string,
    tripId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{ bookings: IBooking[]; total: number }> {
    if (!Types.ObjectId.isValid(operatorId)) {
      return { bookings: [], total: 0 };
    }

    if (tripId && !Types.ObjectId.isValid(tripId)) {
      return { bookings: [], total: 0 };
    }

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const filter: Record<string, unknown> = {
      operatorId: new Types.ObjectId(operatorId),
    };

    if (tripId) {
      filter.tripId = new Types.ObjectId(tripId);
    }

     if (search?.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      const passengers = await User.find({
        $or: [
          { name: searchRegex },
          { email: searchRegex },
        ],
      })
        .select("_id")
        .lean()
        .exec();

      const passengerIds = passengers.map(
        (passenger) => passenger._id,
      );

      filter.$or = [
        { bookingReference: searchRegex },
        { passengerId: { $in: passengerIds } },
      ];
    }

     if (startDate || endDate) {
      const tripDateFilter: Record<string, unknown> = {};

      if (startDate) {
        tripDateFilter.$gte = startDate;
      }

      if (endDate) {
        tripDateFilter.$lte = endDate;
      }

      const trips = await Trip.find({
        operatorId: new Types.ObjectId(operatorId),
        tripDate: tripDateFilter,
        ...(tripId
          ? { _id: new Types.ObjectId(tripId) }
          : {}),
      })
        .select("_id")
        .lean()
        .exec();

      filter.tripId = {
        $in: trips.map((trip) => trip._id),
      };
    }

    const [bookings, total] = await Promise.all([
      this.model
        .find(filter)
        .populate("passengerId", "name email phone")
        .populate("tripId")
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .select("-ticketQrToken")
        .lean<IBooking[]>()
        .exec(),

      this.model.countDocuments(filter).exec(),
    ]);

    return { bookings, total };
  }

   async findBookingDetailsByOperator(
    bookingId: string,
    operatorId: string,
  ): Promise<IBooking | null> {
    if (
      !Types.ObjectId.isValid(bookingId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      return null;
    }

    return this.model
      .findOne({
        _id: new Types.ObjectId(bookingId),
        operatorId: new Types.ObjectId(operatorId),
      })
      .select("-ticketQrToken")
      .populate("passengerId", "name email phone")
      .populate("tripId")
      .populate("checkedInBy", "fullName phone role")
      .lean<IBooking>()
      .exec();
  }

   async findBookingByReferenceForStaff(
    bookingReference: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null> {
    if (
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      return null;
    }

    return this.model
      .findOne({
        bookingReference,
        tripId: new Types.ObjectId(tripId),
        operatorId: new Types.ObjectId(operatorId),
      })
      .select("-ticketQrToken")
      .populate("passengerId", "name email phone")
      .populate("tripId")
      .populate("checkedInBy", "fullName phone role")
      .lean<IBooking>()
      .exec();
  }

   async findBookingDetailsForStaff(
    bookingId: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null> {
    if (
      !Types.ObjectId.isValid(bookingId) ||
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      return null;
    }

    return this.model
      .findOne({
        _id: new Types.ObjectId(bookingId),
        tripId: new Types.ObjectId(tripId),
        operatorId: new Types.ObjectId(operatorId),
      })
      .select("-ticketQrToken")
      .populate("passengerId", "name email phone")
      .populate("tripId")
      .populate("checkedInBy", "fullName phone role")
      .lean<IBooking>()
      .exec();
  }

   async findBookingsByTripForStaff(
    tripId: string,
    operatorId: string,
  ): Promise<IBooking[]> {
    if (
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      return [];
    }

    return this.model
      .find({
        tripId: new Types.ObjectId(tripId),
        operatorId: new Types.ObjectId(operatorId),
      })
      .select("-ticketQrToken")
      .populate("passengerId", "name email phone")
      .populate("checkedInBy", "fullName phone role")
      .sort({ createdAt: -1 })
      .lean<IBooking[]>()
      .exec();
  }

   async updateBoardingStatusForStaff(
    bookingId: string,
    tripId: string,
    operatorId: string,
    staffId: string,
  ): Promise<IBooking | null> {
    if (
      !Types.ObjectId.isValid(bookingId) ||
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(operatorId) ||
      !Types.ObjectId.isValid(staffId)
    ) {
      return null;
    }

    return this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(bookingId),
          tripId: new Types.ObjectId(tripId),
          operatorId: new Types.ObjectId(operatorId),
          bookingStatus: "CONFIRMED",
          paymentStatus: "SUCCESS",
          ticketStatus: "VALID",
          "refund.status": {
            $in: ["NONE", "FAILED"],
          },
        },
        {
          $set: {
            ticketStatus: "BOARDED",
            checkedInBy: new Types.ObjectId(staffId),
            checkedInAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .select("-ticketQrToken")
      .populate("passengerId", "name email phone")
      .populate("tripId")
      .populate("checkedInBy", "fullName phone role")
      .lean<IBooking>()
      .exec();
  }
 
  async findBookingByQrTokenForStaff(
    qrToken: string,
    tripId: string,
    operatorId: string,
  ): Promise<IBooking | null> {
    if (
      !qrToken?.trim() ||
      !Types.ObjectId.isValid(tripId) ||
      !Types.ObjectId.isValid(operatorId)
    ) {
      return null;
    }

    return this.model
      .findOne({
        ticketQrToken: qrToken,
        tripId: new Types.ObjectId(tripId),
        operatorId: new Types.ObjectId(operatorId),
        bookingStatus: "CONFIRMED",
        paymentStatus: "SUCCESS",
        ticketStatus: "VALID",
        "refund.status": {
          $in: ["NONE", "FAILED"],
        },
      })
      .populate("passengerId", "name email phone")
      .populate("checkedInBy", "fullName phone role")
      .select("-ticketQrToken")
      .lean<IBooking>()
      .exec();
  }



   async findPendingRefundBookings(
    limit: number = 50,
  ): Promise<IBooking[]> {
    const safeLimit = Math.min(100, Math.max(1, limit));

    return this.model
      .find({
        bookingStatus: "CANCELLATION_PENDING",
        paymentStatus: "SUCCESS",
        "refund.status": {
          $in: ["PENDING", "UNKNOWN"],
        },
        "refund.razorpayRefundId": {
          $type: "string",
          $ne: "",
        },
      })
      .sort({ "refund.initiatedAt": 1 })
      .limit(safeLimit)
      .lean<IBooking[]>()
      .exec();
  }
async findPassengerIdsByTrip(
  tripId: string,
  operatorId: string,
): Promise<string[]> {
  if (
    !Types.ObjectId.isValid(tripId) ||
    !Types.ObjectId.isValid(operatorId)
  ) {
    return [];
  }

  const passengerIds = await this.model
    .distinct("passengerId", {
      tripId: new Types.ObjectId(tripId),
      operatorId: new Types.ObjectId(operatorId),
      bookingStatus: "CONFIRMED",
      paymentStatus: "SUCCESS",
      ticketStatus: { $in: ["VALID", "BOARDED"] },
    })
    .exec();

  return passengerIds.map((id) => id.toString());
}
 

}

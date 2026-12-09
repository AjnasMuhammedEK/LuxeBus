
import type { Types } from "mongoose";

export interface ITripSchedule {
  _id?: Types.ObjectId;

  operatorId: Types.ObjectId;

  routeId: Types.ObjectId;

  busId: Types.ObjectId;

  driverId: Types.ObjectId;

  conductorId: Types.ObjectId;

  departureTime: string;

  tripDates: string[];

  ticketPrice: number;

  isActive: boolean;

  isDeleted: boolean;

  createdAt?: Date;

  updatedAt?: Date;
}

export interface ICreateTripScheduleDTO {
  routeId: string;

  busId: string;

  driverId: string;

  conductorId: string;

  departureTime: string;

  tripDates: string[];

  ticketPrice: number;
}

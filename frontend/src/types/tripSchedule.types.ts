
export interface IScheduleRouteRef {
  _id?: string;
  routeName?: string;
  name?: string;
  origin?: { name: string } | string;
  destination?: { name: string } | string;
}

export interface IScheduleBusRef {
  registrationNumber: string;
  manufacturer: string;
  model: string;
}

export interface IScheduleStaffRef {
  _id?: string;
  fullName?: string;
  name?: string;
}

export const asObject = <T>(value: unknown): T | null => {
  return typeof value === "object" && value !== null ? (value as T) : null;
};

export interface ITripSchedule {
  _id: string;
  operatorId: string;

  routeId: string | IScheduleRouteRef;
  busId: string | IScheduleBusRef;
  driverId: string | IScheduleStaffRef;
  conductorId: string | IScheduleStaffRef;

  departureTime: string;

  tripDates: string[];

  ticketPrice: number;

  isActive: boolean;
  isDeleted: boolean;

  createdAt?: string;
  updatedAt?: string;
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

export type IUpdateTripScheduleDTO = Partial<ICreateTripScheduleDTO>;

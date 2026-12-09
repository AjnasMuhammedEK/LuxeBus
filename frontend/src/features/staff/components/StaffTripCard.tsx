
import {
  CalendarDays,
  Clock,
  BusFront,
  ArrowRight,
} from "lucide-react";

import type { IStaffTrip } from "@/types/staffTrip.types";

interface StaffTripCardProps {
  trip: IStaffTrip;
  onView: (tripId: string) => void;
}

const StaffTripCard = ({ trip, onView }: StaffTripCardProps) => {
  const statusStyles: Record<string, string> = {
    SCHEDULED: "bg-blue-50 text-blue-700",
    STARTED: "bg-amber-50 text-amber-700",
    COMPLETED: "bg-green-50 text-green-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Trip
          </p>
          <h3 className="mt-1 text-lg font-semibold text-gray-900">
            {trip.routeSnapshot?.routeName || "Assigned Trip"}
          </h3>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            statusStyles[trip.status] || "bg-gray-100 text-gray-700"
          }`}
        >
          {trip.status.replace("_", " ")}
        </span>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-gray-900">
            {trip.routeSnapshot?.origin?.name}
          </p>
          <p className="mt-1 text-xs text-gray-500">Departure</p>
        </div>

        <ArrowRight className="h-5 w-5 shrink-0 text-gray-400" />

        <div className="min-w-0 flex-1 text-right">
          <p className="truncate text-base font-semibold text-gray-900">
            {trip.routeSnapshot?.destination?.name}
          </p>
          <p className="mt-1 text-xs text-gray-500">Destination</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <CalendarDays size={16} className="text-gray-400" />
          <span>
            {new Date(trip.tripDate).toLocaleDateString("en-IN")}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock size={16} className="text-gray-400" />
          <span>{trip.departureTime}</span>
        </div>

        <div className="col-span-2 flex items-center gap-2 text-sm text-gray-600">
          <BusFront size={16} className="text-gray-400" />
          <span>
            {trip.busSnapshot?.registrationNumber || "Bus details unavailable"}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onView(trip._id)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#142e50]"
      >
        View Trip Details
        <ArrowRight size={16} />
      </button>
    </div>
  );
};

export default StaffTripCard;

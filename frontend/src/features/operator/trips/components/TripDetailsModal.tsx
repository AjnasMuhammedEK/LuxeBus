
import { useEffect, useState, type ComponentProps } from "react";
import {
  Users,
  LoaderCircle,
  UserRound,
  Armchair,
  MapPin,
  CreditCard,
  CalendarDays,
  X,
  Bus,
  Clock,
  IndianRupee,
} from "lucide-react";
import toast from "react-hot-toast";

import type { ITrip } from "@/types/trip.types";
import { getTripBookings } from "../service/tripService";
import StaffSeatLayout from "@/features/staff/components/StaffSeatLayout";

interface TripDetailsModalProps {
  open: boolean;
  trip: ITrip | null;
  onClose: () => void;
}
  
interface DetailProps {
  label: string;
  value?: string | number | null;
}

interface IBookingPoint {
  name?: string;
  address?: string;
}

interface IBookingPassenger {
  name?: string;
  email?: string;
  phone?: string;
}

interface IBookingSeat {
  seatId?: string;
  seatNumber?: string;
  type?: string;
  fare?: number;
}

interface ITripBooking {
  _id: string;
  bookingReference?: string;
  passengerId?: IBookingPassenger | string | null;
  seats?: IBookingSeat[];
  boardingPoint?: IBookingPoint;
  droppingPoint?: IBookingPoint;
  totalAmount?: number;
  currency?: string;
  bookingStatus?: string;
  paymentStatus?: string;
  ticketStatus?: string;
  createdAt?: string;
  confirmedAt?: string;
}

interface IBookingResponse {
  bookings?: ITripBooking[];
  data?: unknown;
  result?: unknown;
  payload?: unknown;
}

const extractBookings = (response: unknown): ITripBooking[] => {
  let current = response;

  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(current)) {
      return current as ITripBooking[];
    }

    if (!current || typeof current !== "object") {
      break;
    }

    const object = current as IBookingResponse;

    if (Array.isArray(object.bookings)) {
      return object.bookings;
    }

    current = object.data ?? object.result ?? object.payload;
  }

  return [];
};

const formatDate = (value: string) => {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatStatus = (status: ITrip["status"]) => {
  switch (status) {
    case "SCHEDULED":
      return "Scheduled";
    case "STARTED":
      return "Started";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
};

const getStatusStyle = (status?: string) => {
  switch (status?.toUpperCase()) {
    case "CONFIRMED":
    case "SUCCESS":
    case "VALID":
    case "BOARDED":
      return "bg-green-50 text-green-700";

    case "PENDING":
    case "PENDING_PAYMENT":
    case "LOCKED":
      return "bg-amber-50 text-amber-700";

    case "FAILED":
    case "CANCELLED":
    case "EXPIRED":
      return "bg-red-50 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
};

const Detail = ({ label, value }: DetailProps) => (
  <div className="min-w-0">
    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
      {label}
    </p>
    <p className="mt-1 break-words text-sm font-semibold text-slate-800">
      {value || "—"}
    </p>
  </div>
);

const TripDetailsModal = ({
  open,
  trip,
  onClose,
}: TripDetailsModalProps) => {
  const [bookings, setBookings] = useState<ITripBooking[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [bookingError, setBookingError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!open || !trip?._id) {
      setBookings([]);
      setBookingError(false);
      return;
    }

    let cancelled = false;

    const fetchBookings = async () => {
      try {
        setIsLoadingBookings(true);
        setBookingError(false);

        const response = await getTripBookings(trip._id);

        if (cancelled) return;

        setBookings(extractBookings(response));
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to fetch trip passengers:", error);

        setBookings([]);
        setBookingError(true);
        toast.error("Failed to load traveller details");
      } finally {
        if (!cancelled) {
          setIsLoadingBookings(false);
        }
      }
    };

    void fetchBookings();

    return () => {
      cancelled = true;
    };
  }, [open, trip?._id, refreshKey]);

  if (!open || !trip) return null;

  const availableSeats =
    trip.seats?.filter((seat) => seat.status === "AVAILABLE").length ?? 0;

  const bookedSeats =
    trip.seats?.filter((seat) => seat.status === "BOOKED").length ?? 0;

  const lockedSeats =
    trip.seats?.filter((seat) => seat.status === "LOCKED").length ?? 0;

  const confirmedBookings = bookings.filter(
    (booking) => booking.bookingStatus === "CONFIRMED",
  ).length;

  const seatLayout =
    trip.busSnapshot?.seatLayoutSnapshot as unknown as
      ComponentProps<typeof StaffSeatLayout>["layout"];

  const tripLayoutSeats =
    trip.seats as unknown as
      ComponentProps<typeof StaffSeatLayout>["seats"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-slate-50 shadow-2xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Trip Details
              </h2>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  trip.status === "SCHEDULED"
                    ? "bg-blue-50 text-blue-700"
                    : trip.status === "STARTED"
                      ? "bg-amber-50 text-amber-700"
                      : trip.status === "COMPLETED"
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                }`}
              >
                {formatStatus(trip.status)}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Complete information about this trip
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="Close"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Route banner */}
          <section className="rounded-2xl bg-gradient-to-br from-blue-700 to-indigo-800 p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-200">
              {trip.routeSnapshot?.routeName || "Unnamed route"}
            </p>

            <div className="mt-4 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase text-blue-200">From</p>
                <p className="break-words text-lg font-bold sm:text-2xl">
                  {trip.routeSnapshot?.origin?.name || "—"}
                </p>
              </div>

              <div className="flex flex-1 items-center gap-2 text-blue-200">
                <span className="hidden flex-1 border-t border-dashed border-blue-300/60 sm:block" />
                <Bus className="mx-auto h-5 w-5 shrink-0" />
                <span className="hidden flex-1 border-t border-dashed border-blue-300/60 sm:block" />
              </div>

              <div className="min-w-0 flex-1 text-right">
                <p className="text-[11px] uppercase text-blue-200">To</p>
                <p className="break-words text-lg font-bold sm:text-2xl">
                  {trip.routeSnapshot?.destination?.name || "—"}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <CalendarDays className="h-5 w-5 text-blue-200" />
                <div>
                  <p className="text-[11px] text-blue-200">Trip Date</p>
                  <p className="text-sm font-semibold">
                    {formatDate(trip.tripDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-blue-200" />
                <div>
                  <p className="text-[11px] text-blue-200">Departure Time</p>
                  <p className="text-sm font-semibold">
                    {trip.departureTime || "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <IndianRupee className="h-5 w-5 text-blue-200" />
                <div>
                  <p className="text-[11px] text-blue-200">Ticket Price</p>
                  <p className="text-sm font-semibold">
                    ₹{Number(trip.ticketPrice).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Schedule and seats */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Clock className="h-4 w-4 text-blue-700" />
                Journey Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Detail
                  label="Departure"
                  value={formatDateTime(trip.departureAt)}
                />
                <Detail
                  label="Arrival"
                  value={formatDateTime(trip.arrivalAt)}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Armchair className="h-4 w-4 text-blue-700" />
                Seat Availability
              </h3>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-green-50 p-3 text-center">
                  <p className="text-2xl font-bold text-green-800">
                    {availableSeats}
                  </p>
                  <p className="text-xs text-green-700">Available</p>
                </div>

                <div className="rounded-xl bg-blue-50 p-3 text-center">
                  <p className="text-2xl font-bold text-blue-800">
                    {bookedSeats}
                  </p>
                  <p className="text-xs text-blue-700">Booked</p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-center">
                  <p className="text-2xl font-bold text-amber-800">
                    {lockedSeats}
                  </p>
                  <p className="text-xs text-amber-700">Locked</p>
                </div>
              </div>
            </section>
          </div>

          {/* Bus and staff */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Bus className="h-4 w-4 text-blue-700" />
                Bus Information
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <Detail
                  label="Registration Number"
                  value={trip.busSnapshot?.registrationNumber}
                />
                <Detail
                  label="Manufacturer"
                  value={trip.busSnapshot?.manufacturer}
                />
                <Detail label="Model" value={trip.busSnapshot?.model} />
                <Detail label="Bus Type" value={trip.busSnapshot?.busType} />
                <Detail
                  label="Seat Capacity"
                  value={String(
                    trip.busSnapshot?.seatLayoutSnapshot?.totalCapacity ?? 0,
                  )}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <UserRound className="h-4 w-4 text-blue-700" />
                Staff Information
              </h3>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-3">
                  <Detail
                    label="Driver"
                    value={trip.driverSnapshot?.fullName}
                  />
                  <Detail
                    label="Driver Phone"
                    value={trip.driverSnapshot?.phone}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-3">
                  <Detail
                    label="Conductor"
                    value={trip.conductorSnapshot?.fullName}
                  />
                  <Detail
                    label="Conductor Phone"
                    value={trip.conductorSnapshot?.phone}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Bus Seat Layout */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Armchair className="h-4 w-4 text-blue-700" />
                Bus Seat Layout
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Seat positions and live availability for this trip
              </p>
            </div>

            {trip.busSnapshot?.seatLayoutSnapshot ? (
              <StaffSeatLayout
                layout={seatLayout}
                seats={tripLayoutSeats}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                Seat layout is not available for this trip.
              </div>
            )}
          </section>

          {/* Travellers */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Users className="h-4 w-4 text-blue-700" />
                  Traveller Details
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Passenger bookings for this trip
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  Total Bookings: {bookings.length}
                </span>

                <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                  Confirmed Bookings: {confirmedBookings}
                </span>

                <button
                  type="button"
                  onClick={() => setRefreshKey((previous) => previous + 1)}
                  disabled={isLoadingBookings}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Refresh
                </button>
              </div>
            </div>

            {isLoadingBookings ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 py-12">
                <LoaderCircle className="h-7 w-7 animate-spin text-blue-700" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading traveller details...
                </p>
              </div>
            ) : bookingError ? (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-10 text-center">
                <p className="text-sm font-semibold text-red-700">
                  Failed to load traveller details
                </p>
                <p className="mt-1 text-xs text-red-500">
                  Please try refreshing the traveller list.
                </p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center">
                <Users className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No travellers yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Passenger bookings will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => {
                  const passenger =
                    typeof booking.passengerId === "object" &&
                    booking.passengerId !== null
                      ? booking.passengerId
                      : null;

                  return (
                    <div
                      key={booking._id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-md"
                    >
                      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs text-slate-400">
                            Booking Reference
                          </p>
                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {booking.bookingReference || "—"}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              booking.bookingStatus,
                            )}`}
                          >
                            {booking.bookingStatus || "Unknown"}
                          </span>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              booking.paymentStatus,
                            )}`}
                          >
                            Payment: {booking.paymentStatus || "Unknown"}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-5 p-4">
                        <div>
                          <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                            <UserRound className="h-4 w-4" />
                            Passenger Information
                          </h4>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Detail
                              label="Passenger Name"
                              value={passenger?.name}
                            />
                            <Detail
                              label="Email"
                              value={passenger?.email}
                            />
                            <Detail
                              label="Phone"
                              value={passenger?.phone}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                              <MapPin className="h-4 w-4" />
                              Boarding Point
                            </h4>

                            <p className="text-sm font-semibold text-slate-800">
                              {booking.boardingPoint?.name || "—"}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {booking.boardingPoint?.address || ""}
                            </p>
                          </div>

                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                              <MapPin className="h-4 w-4" />
                              Dropping Point
                            </h4>

                            <p className="text-sm font-semibold text-slate-800">
                              {booking.droppingPoint?.name || "—"}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {booking.droppingPoint?.address || ""}
                            </p>
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                            <Armchair className="h-4 w-4" />
                            Seat Information
                          </h4>

                          {booking.seats && booking.seats.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {booking.seats.map((seat, index) => (
                                <div
                                  key={
                                    seat.seatId ||
                                    `${seat.seatNumber}-${index}`
                                  }
                                  className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2"
                                >
                                  <p className="text-xs font-bold text-blue-800">
                                    {seat.seatNumber || "Seat"}
                                  </p>
                                  <p className="mt-1 text-[11px] text-blue-600">
                                    {seat.type || "—"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-400">
                              No seat information available
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                          <Detail
                            label="Total Amount"
                            value={`${booking.currency || "INR"} ${Number(
                              booking.totalAmount || 0,
                            ).toLocaleString("en-IN")}`}
                          />

                          <Detail
                            label="Ticket Status"
                            value={booking.ticketStatus}
                          />

                          <Detail
                            label="Booking Date"
                            value={
                              booking.createdAt
                                ? formatDateTime(booking.createdAt)
                                : "—"
                            }
                          />
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>
                            {booking.confirmedAt
                              ? `Confirmed: ${formatDateTime(
                                  booking.confirmedAt,
                                )}`
                              : "Booking not yet confirmed"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default TripDetailsModal;

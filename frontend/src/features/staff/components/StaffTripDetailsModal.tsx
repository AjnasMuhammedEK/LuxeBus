
import { useCallback, useEffect, useState } from "react";
import {
  X,
  MapPin,
  CalendarDays,
  Clock,
  BusFront,
  UserRound,
  Phone,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  RefreshCw,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";

import type {
  IStaffTrip,
  IStaffBooking,
} from "@/types/staffTrip.types";

import StaffSeatLayout from "./StaffSeatLayout";
import StaffQrScanner from "./StaffQrScanner";

import {
  getStaffTripById,
  getStaffTripBookings,
  verifyPassenger,
  updateBoardingStatus,
  updateStaffTripStatus,
  scanStaffPassengerQr,
} from "../services/staffTripService";

interface StaffTripDetailsModalProps {
  tripId: string;
  onClose: () => void;
  onUpdated: () => void;
}

const StaffTripDetailsModal = ({
  tripId,
  onClose,
  onUpdated,
}: StaffTripDetailsModalProps) => {
  const [trip, setTrip] = useState<IStaffTrip | null>(null);
  const [bookings, setBookings] = useState<IStaffBooking[]>([]);

  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingReference, setBookingReference] = useState("");

  const [verifiedBooking, setVerifiedBooking] =
    useState<IStaffBooking | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [boardingLoading, setBoardingLoading] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [showQrScanner, setShowQrScanner] = useState(false);
  const [qrVerifying, setQrVerifying] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      setBookingsLoading(true);

      const data = await getStaffTripBookings(tripId);

      const filteredBookings = data.filter(
        (booking: IStaffBooking) =>
          booking.paymentStatus === "SUCCESS" ||
          booking.paymentStatus === "REFUNDED",
      );

      setBookings(filteredBookings);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to fetch passenger bookings",
      );
    } finally {
      setBookingsLoading(false);
    }
  }, [tripId]);

  const fetchTrip = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getStaffTripById(tripId);
      setTrip(data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to fetch trip",
      );
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  const refreshTripData = useCallback(async () => {
    await Promise.all([fetchTrip(), fetchBookings()]);
  }, [fetchTrip, fetchBookings]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void refreshTripData();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [refreshTripData]);

  const handleVerifyPassenger = async () => {
    if (!bookingReference.trim()) {
      toast.error("Enter booking reference");
      return;
    }

    try {
      setVerifying(true);

      const booking = await verifyPassenger(
        tripId,
        bookingReference.trim(),
      );

      setVerifiedBooking(booking);

      toast.success("Passenger verified successfully");
    } catch (error) {
      setVerifiedBooking(null);

      toast.error(
        error instanceof Error
          ? error.message
          : "Passenger verification failed",
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleQrScan = useCallback(
    async (qrToken: string) => {
      try {
        setQrVerifying(true);
        setVerifiedBooking(null);

        const booking = await scanStaffPassengerQr(
          tripId,
          qrToken,
        );

        setVerifiedBooking(booking);
        setBookingReference(booking.bookingReference);
        setShowQrScanner(false);

        toast.success("Passenger verified successfully");
      } catch (error) {
        setShowQrScanner(false);

        toast.error(
          error instanceof Error
            ? error.message
            : "QR verification failed",
        );
      } finally {
        setQrVerifying(false);
      }
    },
    [tripId],
  );

  const handleBoarding = async () => {
    if (!verifiedBooking) return;

    if (verifiedBooking.ticketStatus !== "VALID") {
      toast.error("This ticket is not eligible for boarding");
      return;
    }

    try {
      setBoardingLoading(true);

      const booking = await updateBoardingStatus(
        tripId,
        verifiedBooking._id,
      );

      setVerifiedBooking(booking);

      await fetchBookings();

      toast.success("Passenger marked as boarded successfully");

      onUpdated();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update boarding",
      );
    } finally {
      setBoardingLoading(false);
    }
  };

  const handleTripStatusChange = async (
    status: "STARTED" | "COMPLETED",
  ) => {
    try {
      setStatusUpdating(true);

      const updatedTrip = await updateStaffTripStatus(
        tripId,
        status,
      );

      setTrip(updatedTrip);

      setVerifiedBooking(null);
      setBookingReference("");

      if (status === "STARTED") {
        toast.success("Trip started successfully");
      } else {
        toast.success("Journey completed successfully");
      }

      onUpdated();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update trip status",
      );
    } finally {
      setStatusUpdating(false);
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "CONFIRMED":
      case "SUCCESS":
      case "VALID":
      case "BOARDED":
      case "COMPLETED":
        return "bg-green-100 text-green-700";

      case "PENDING":
      case "PENDING_PAYMENT":
        return "bg-yellow-100 text-yellow-700";

      case "CANCELLED":
      case "FAILED":
      case "PAYMENT_FAILED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const getTripStatusStyle = (status: string) => {
    switch (status) {
      case "SCHEDULED":
        return "bg-blue-100 text-blue-700";

      case "STARTED":
        return "bg-amber-100 text-amber-700";

      case "COMPLETED":
        return "bg-green-100 text-green-700";

      case "CANCELLED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 sm:px-7">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Trip Details
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Staff trip management
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
          >
            <X size={21} />
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0B1F3A]" />
          </div>
        ) : !trip ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Trip details are unavailable.
          </div>
        ) : (
          <div className="space-y-7 p-5 sm:p-7">
            <div className="rounded-xl bg-[#0B1F3A] p-5 text-white">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-300">
                  {trip.routeSnapshot?.routeName || "Assigned Trip"}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getTripStatusStyle(trip.status)}`}
                >
                  {trip.status.replace("_", " ")}
                </span>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-xl font-bold">
                    {trip.routeSnapshot?.origin?.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-300">
                    Origin
                  </p>
                </div>

                <MapPin className="h-6 w-6 shrink-0 text-[#C9A227]" />

                <div className="min-w-0 text-right">
                  <h3 className="truncate text-xl font-bold">
                    {trip.routeSnapshot?.destination?.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-300">
                    Destination
                  </p>
                </div>
              </div>
            </div>

            <section>
              <h3 className="mb-4 font-semibold text-gray-900">
                Trip Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InfoItem
                  icon={<CalendarDays size={18} />}
                  label="Trip Date"
                  value={formatDate(trip.tripDate)}
                />

                <InfoItem
                  icon={<Clock size={18} />}
                  label="Departure Time"
                  value={trip.departureTime || "N/A"}
                />

                <InfoItem
                  icon={<BusFront size={18} />}
                  label="Bus Number"
                  value={trip.busSnapshot?.registrationNumber || "N/A"}
                />

                <InfoItem
                  icon={<BusFront size={18} />}
                  label="Bus Type"
                  value={trip.busSnapshot?.busType || "N/A"}
                />

                <InfoItem
                  icon={<IndianRupee size={18} />}
                  label="Ticket Price"
                  value={`₹${trip.ticketPrice}`}
                />

                <InfoItem
                  icon={<Users size={18} />}
                  label="Total Capacity"
                  value={String(
                    trip.busSnapshot?.seatLayoutSnapshot?.totalCapacity ?? 0,
                  )}
                />
              </div>
            </section>

            <section>
              <h3 className="mb-4 font-semibold text-gray-900">
                Assigned Staff
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <StaffInfo
                  title="Driver"
                  name={trip.driverSnapshot?.fullName}
                  phone={trip.driverSnapshot?.phone}
                />

                <StaffInfo
                  title="Conductor"
                  name={trip.conductorSnapshot?.fullName}
                  phone={trip.conductorSnapshot?.phone}
                />
              </div>
            </section>

            <section>
              <div className="mb-4">
                <h3 className="font-semibold text-gray-900">
                  Bus Seat Layout
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Live seat availability for this trip
                </p>
              </div>

              {trip.busSnapshot?.seatLayoutSnapshot ? (
                <StaffSeatLayout
                  layout={trip.busSnapshot.seatLayoutSnapshot}
                  seats={trip.seats || []}
                />
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
                  Seat layout is not available for this trip.
                </div>
              )}
            </section>

            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Passenger Bookings
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Confirmed and refunded passenger bookings
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void fetchBookings()}
                  disabled={bookingsLoading}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={bookingsLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {bookingsLoading ? (
                <div className="flex justify-center rounded-xl border border-gray-200 p-8">
                  <Loader2 className="h-6 w-6 animate-spin text-[#0B1F3A]" />
                </div>
              ) : bookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center">
                  <Users className="mx-auto h-8 w-8 text-gray-300" />
                  <p className="mt-3 text-sm font-medium text-gray-600">
                    No passenger bookings found.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => (
                    <div
                      key={booking._id}
                      className="rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {booking.passengerId?.name || "Passenger"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Booking: {booking.bookingReference}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(booking.ticketStatus)}`}
                        >
                          {booking.ticketStatus}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Phone size={15} />
                          {booking.passengerId?.phone || "N/A"}
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <Mail size={15} />
                          <span className="break-all">
                            {booking.passengerId?.email || "N/A"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <BusFront size={15} />
                          Seats:{" "}
                          {booking.seats
                            ?.map((seat) => seat.seatNumber)
                            .join(", ") || "N/A"}
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <IndianRupee size={15} />
                          {booking.totalAmount}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                        <StatusBadge
                          label="Booking"
                          status={booking.bookingStatus}
                          getStatusStyle={getStatusStyle}
                        />

                        <StatusBadge
                          label="Payment"
                          status={booking.paymentStatus}
                          getStatusStyle={getStatusStyle}
                        />

                        <StatusBadge
                          label="Ticket"
                          status={booking.ticketStatus}
                          getStatusStyle={getStatusStyle}
                        />
                      </div>

                      {booking.checkedInBy && (
                        <div className="mt-3 rounded-lg bg-green-50 p-3 text-xs text-green-700">
                          <p className="font-semibold">
                            Checked in by {booking.checkedInBy.fullName}
                          </p>
                          <p className="mt-1">
                            {booking.checkedInBy.role} ·{" "}
                            {booking.checkedInBy.phone}
                          </p>

                          {booking.checkedInAt && (
                            <p className="mt-1">
                              {new Date(
                                booking.checkedInAt,
                              ).toLocaleString("en-IN")}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <StaffQrScanner
              isOpen={showQrScanner}
              canScan={
                trip.status !== "COMPLETED" &&
                trip.status !== "CANCELLED"
              }
              verifying={qrVerifying}
              onToggle={() => setShowQrScanner((previous) => !previous)}
              onScan={handleQrScan}
              onClose={() => setShowQrScanner(false)}
            />

            <section className="rounded-xl border border-gray-200 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="text-[#C9A227]" size={20} />
                <h3 className="font-semibold text-gray-900">
                  Passenger Verification
                </h3>
              </div>

              <p className="mt-2 text-sm text-gray-500">
                Scan the passenger's QR code or enter their booking
                reference to verify the ticket.
              </p>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={bookingReference}
                  onChange={(event) => {
                    setBookingReference(event.target.value);
                    setVerifiedBooking(null);
                  }}
                  placeholder="Enter booking reference"
                  disabled={
                    trip.status === "COMPLETED" ||
                    trip.status === "CANCELLED"
                  }
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#0B1F3A] disabled:bg-gray-100"
                />

                <button
                  type="button"
                  onClick={handleVerifyPassenger}
                  disabled={
                    verifying ||
                    trip.status === "COMPLETED" ||
                    trip.status === "CANCELLED"
                  }
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {verifying && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  Verify
                </button>
              </div>

              {verifiedBooking && (
                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
                    <CheckCircle2 size={17} />
                    Passenger Verified
                  </div>

                  <div className="mt-3 space-y-2 text-sm text-gray-700">
                    <p>
                      Booking: {verifiedBooking.bookingReference}
                    </p>

                    <p>
                      Passenger: {verifiedBooking.passengerId?.name || "N/A"}
                    </p>

                    <p>
                      Phone: {verifiedBooking.passengerId?.phone || "N/A"}
                    </p>

                    <p>
                      Seats:{" "}
                      {verifiedBooking.seats
                        ?.map((seat) => seat.seatNumber)
                        .join(", ") || "N/A"}
                    </p>

                    <p>
                      Ticket Status: {verifiedBooking.ticketStatus}
                    </p>
                  </div>

                  {verifiedBooking.ticketStatus === "VALID" && (
                    <button
                      type="button"
                      onClick={handleBoarding}
                      disabled={
                        boardingLoading ||
                        trip.status === "COMPLETED" ||
                        trip.status === "CANCELLED"
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                    >
                      {boardingLoading && (
                        <Loader2 size={16} className="animate-spin" />
                      )}

                      {boardingLoading
                        ? "Updating Boarding..."
                        : "Mark Passenger as Boarded"}
                    </button>
                  )}

                  {verifiedBooking.ticketStatus === "BOARDED" && (
                    <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-green-700">
                      <CheckCircle2 size={17} />
                      Passenger has already boarded.
                    </p>
                  )}
                </div>
              )}
            </section>

            {trip.status === "SCHEDULED" && (
              <button
                type="button"
                onClick={() => handleTripStatusChange("STARTED")}
                disabled={statusUpdating}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-3 font-semibold text-white transition hover:bg-[#142e50] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {statusUpdating && (
                  <Loader2 size={17} className="animate-spin" />
                )}

                {statusUpdating ? "Starting Trip..." : "Start Trip"}
              </button>
            )}

            {trip.status === "STARTED" && (
              <button
                type="button"
                onClick={() => handleTripStatusChange("COMPLETED")}
                disabled={statusUpdating}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {statusUpdating && (
                  <Loader2 size={17} className="animate-spin" />
                )}

                {statusUpdating
                  ? "Completing Journey..."
                  : "Complete Journey"}
              </button>
            )}

            {trip.status === "COMPLETED" && (
              <div className="flex items-center gap-2 rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-700">
                <CheckCircle2 size={18} />
                This journey has been completed.
              </div>
            )}

            {trip.status === "CANCELLED" && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700">
                <AlertCircle size={18} />
                This trip has been cancelled.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const InfoItem = ({ icon, label, value }: InfoItemProps) => (
  <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
    <div className="text-gray-500">{icon}</div>
    <div className="min-w-0">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-gray-900">
        {value}
      </p>
    </div>
  </div>
);

interface StaffInfoProps {
  title: string;
  name?: string;
  phone?: string;
}

const StaffInfo = ({ title, name, phone }: StaffInfoProps) => (
  <div className="rounded-lg border border-gray-200 p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
      {title}
    </p>

    <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
      <UserRound size={16} />
      {name || "Not available"}
    </div>

    {phone && (
      <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
        <Phone size={15} />
        {phone}
      </div>
    )}
  </div>
);

interface StatusBadgeProps {
  label: string;
  status: string;
  getStatusStyle: (status: string) => string;
}

const StatusBadge = ({
  label,
  status,
  getStatusStyle,
}: StatusBadgeProps) => (
  <span
    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(status)}`}
  >
    {label}: {status}
  </span>
);

export default StaffTripDetailsModal;

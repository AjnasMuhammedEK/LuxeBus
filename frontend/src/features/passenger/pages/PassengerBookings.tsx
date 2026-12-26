
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BusFront,
  CalendarDays,
  Clock,
  Ticket,
  RefreshCw,
  MessageSquareText,
} from "lucide-react";

import {
  getPassengerBookings,
  getPassengerBookingById,
} from "../services/passengerTripService";

import PassengerBookingDetails from "../components/PassengerBookingDetails";
import PassengerTripMessagesModal from "../components/PassengerTripMessagesModal";

import type { IPassengerBookingListItem } from "@/types/passengerTrip.types";

const PassengerBookings = () => {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<IPassengerBookingListItem[]>([]);
  const [selectedBooking, setSelectedBooking] =
    useState<IPassengerBookingListItem | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBookings = async () => {
    try {
      setError("");

      const response = await getPassengerBookings();

      const filteredBookings = response.filter(
        (booking) =>
          booking.paymentStatus === "SUCCESS" ||
          booking.paymentStatus === "REFUNDED",
      );

      setBookings(filteredBookings);

      setSelectedBooking((currentBooking) => {
        if (!currentBooking) {
          return null;
        }

        return (
          filteredBookings.find(
            (booking) => booking._id === currentBooking._id,
          ) ?? null
        );
      });
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to fetch your bookings.",
      );
    }
  };

  const refreshSelectedBooking = async () => {
    if (!selectedBooking) {
      await fetchBookings();
      return;
    }

    const bookingId = selectedBooking._id;

    await fetchBookings();

    try {
      const updatedBooking = await getPassengerBookingById(bookingId);

      setSelectedBooking((currentBooking) => {
        if (!currentBooking || currentBooking._id !== bookingId) {
          return currentBooking;
        }

        if (
          updatedBooking.paymentStatus !== "SUCCESS" &&
          updatedBooking.paymentStatus !== "REFUNDED"
        ) {
          return null;
        }

        const updatedListItem: IPassengerBookingListItem = {
          ...updatedBooking,
          tripId: currentBooking.tripId,
        };

        return updatedListItem;
      });
    } catch (error) {
      console.error("Unable to refresh booking details:", error);
    }
  };

  useEffect(() => {
    const loadBookings = async () => {
      setLoading(true);
      await fetchBookings();
      setLoading(false);
    };

    void loadBookings();
  }, []);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "CONFIRMED":
      case "SUCCESS":
      case "VALID":
      case "PROCESSED":
        return "bg-emerald-50 text-emerald-700";

      case "PENDING_PAYMENT":
      case "PENDING":
      case "CANCELLATION_PENDING":
      case "INITIATING":
      case "UNKNOWN":
        return "bg-amber-50 text-amber-700";

      case "PAYMENT_FAILED":
      case "FAILED":
        return "bg-red-50 text-red-700";

      case "CANCELLED":
      case "REFUNDED":
        return "bg-gray-100 text-gray-600";

      case "EXPIRED":
        return "bg-orange-50 text-orange-700";

      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#0B1F3A] border-t-transparent" />

          <p className="mt-4 text-sm text-gray-500">
            Loading your bookings...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
              My Bookings
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              View and manage your bus booking details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchBookings()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!error && bookings.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
            <Ticket size={48} className="mx-auto text-gray-300" />

            <h2 className="mt-5 text-xl font-bold text-gray-900">
              No bookings yet
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Your confirmed bus bookings will appear here.
            </p>

            <button
              type="button"
              onClick={() => navigate("/trips")}
              className="mt-6 rounded-lg bg-[#0B1F3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Explore Trips
            </button>
          </div>
        )}

        <div className="space-y-5">
          {bookings.map((booking) => {
            const trip = booking.tripId;

            return (
              <div
                key={booking._id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                      Booking reference
                    </p>

                    <p className="mt-1 font-bold tracking-wide text-[#0B1F3A]">
                      {booking.bookingReference}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                      booking.bookingStatus,
                    )}`}
                  >
                    {booking.bookingStatus.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <BusFront
                          size={22}
                          className="shrink-0 text-[#C9A227]"
                        />

                        <p className="text-sm font-semibold text-gray-700">
                          {booking.operatorId.legalEntityName}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <div className="min-w-0">
                          <p className="text-lg font-bold text-gray-900">
                            {trip.routeSnapshot.origin.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            From
                          </p>
                        </div>

                        <div className="flex min-w-12 flex-1 items-center">
                          <div className="h-px w-full border-t border-dashed border-gray-300" />

                          <BusFront
                            size={18}
                            className="mx-2 shrink-0 text-[#C9A227]"
                          />

                          <div className="h-px w-full border-t border-dashed border-gray-300" />
                        </div>

                        <div className="min-w-0 text-right">
                          <p className="text-lg font-bold text-gray-900">
                            {trip.routeSnapshot.destination.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            To
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <CalendarDays
                            size={16}
                            className="text-gray-400"
                          />

                          {formatDate(trip.departureAt)}
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock
                            size={16}
                            className="text-gray-400"
                          />

                          {trip.departureTime}
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Ticket
                            size={16}
                            className="text-gray-400"
                          />

                          {booking.seats.length} seat(s)
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:min-w-40 sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                      <div>
                        <p className="text-xs text-gray-400">
                          Total amount
                        </p>

                        <p className="mt-1 text-xl font-extrabold text-[#0B1F3A]">
                          ₹{booking.totalAmount.toLocaleString("en-IN")}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {booking.paymentStatus.replaceAll("_", " ")}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:flex-col">
                        <button
                          type="button"
                          onClick={() => setSelectedTripId(String(trip._id))}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <MessageSquareText size={16} />
                          Trip Messages
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                        >
                          View Details
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PassengerBookingDetails
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onBookingUpdated={refreshSelectedBooking}
      />

      {selectedTripId && (
        <PassengerTripMessagesModal
          tripId={selectedTripId}
          onClose={() => setSelectedTripId(null)}
        />
      )}
    </main>
  );
};

export default PassengerBookings;


import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  Ticket,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import type { ITrip } from "@/types/trip.types";
import type { IOperatorBooking } from "@/types/operatorBooking.types";

import { getTrips } from "@/features/operator/trips/service/tripService";

import {
  getOperatorBookings,
  getOperatorBookingDetails,
} from "../service/operatorBookingService";

import OperatorBookingDetailsModal from "../components/OperatorBookingDetailsModal";

const PAGE_SIZE = 5;

const OperatorBookingManagement = () => {
  const [bookings, setBookings] = useState<IOperatorBooking[]>([]);
  const [trips, setTrips] = useState<ITrip[]>([]);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [selectedTrip, setSelectedTrip] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isTripsLoading, setIsTripsLoading] = useState(true);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const [selectedBooking, setSelectedBooking] =
    useState<IOperatorBooking | null>(null);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const fetchTrips = async () => {
      try {
        setIsTripsLoading(true);

        const response = await getTrips({
          page: 1,
          limit: 100,
        });

        if (!cancelled) {
          setTrips(response.trips || []);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to load trips",
          );
        }
      } finally {
        if (!cancelled) {
          setIsTripsLoading(false);
        }
      }
    };

    void fetchTrips();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchBookings = async () => {
      try {
        setIsLoading(true);

        const response = await getOperatorBookings({
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          tripId: selectedTrip || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });

        if (!cancelled) {
          // Display only bookings with successful payments or completed refunds.
const filteredBookings = (response.bookings || []).filter(
  (booking: IOperatorBooking) =>
    booking.paymentStatus === "SUCCESS" ||
    booking.paymentStatus === "REFUNDED",
);
          setBookings(filteredBookings);
          setTotal(response.total || 0);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to load bookings",
          );

          setBookings([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void fetchBookings();

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, selectedTrip, startDate, endDate]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];

    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }

    return pages;
  }, [totalPages]);

  const handleViewBooking = async (bookingId: string) => {
    try {
      setIsDetailsLoading(true);

      const response = await getOperatorBookingDetails(bookingId);

      if (response.booking) {
        // Prevent opening unpaid or failed bookings through the details action.
        if (
          response.booking.paymentStatus !== "SUCCESS" &&
          response.booking.paymentStatus !== "REFUNDED"
        ) {
          toast.error("This booking does not have a successful payment.");
          return;
        }

        setSelectedBooking(response.booking);
      } else {
        toast.error("Booking details not found");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load booking details",
      );
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedTrip("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "CONFIRMED":
      case "SUCCESS":
        return "bg-green-100 text-green-700";

      case "CANCELLATION_PENDING":
      case "PENDING":
      case "INITIATING":
      case "UNKNOWN":
        return "bg-yellow-100 text-yellow-700";

      case "CANCELLED":
      case "REFUNDED":
        return "bg-slate-100 text-slate-600";

      case "PAYMENT_FAILED":
      case "FAILED":
      case "EXPIRED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Booking Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage your operator bookings
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-3 text-blue-900">
          <Ticket size={20} />
          <div>
            <p className="text-xs text-blue-700">Total Bookings</p>
            <p className="font-bold">{total}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking or passenger..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-800 focus:ring-1 focus:ring-blue-800"
            />
          </div>

          <select
            value={selectedTrip}
            onChange={(e) => {
              setSelectedTrip(e.target.value);
              setPage(1);
            }}
            disabled={isTripsLoading}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-800"
          >
            <option value="">
              {isTripsLoading ? "Loading trips..." : "All Trips"}
            </option>

            {trips.map((trip) => (
              <option key={trip._id} value={trip._id}>
                {trip.routeSnapshot.routeName} - {trip.tripDate}
              </option>
            ))}
          </select>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Journey From
            </label>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Journey To
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-800"
            />
          </div>
        </div>

        {(search || selectedTrip || startDate || endDate) && (
          <div className="mt-3 flex justify-end">
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
            >
              <X size={15} />
              Clear filters
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-800">Bookings</h2>
        </div>

        {isLoading ? (
          <div className="flex min-h-52 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-900 border-t-transparent" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-4 text-center">
            <Ticket size={35} className="mb-3 text-slate-300" />
            <p className="font-medium text-slate-700">
              No bookings found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Booking Reference</th>
                    <th className="px-5 py-4">Passenger</th>
                    <th className="px-5 py-4">Trip</th>
                    <th className="px-5 py-4">Journey Date</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {bookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {booking.bookingReference}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {booking.passengerId?.name || "N/A"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {booking.passengerId?.phone || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {booking.tripId?.routeSnapshot?.routeName || "N/A"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {booking.tripId?.departureTime || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {booking.tripId?.tripDate || "N/A"}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        {formatCurrency(booking.totalAmount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                            booking.bookingStatus,
                          )}`}
                        >
                          {booking.bookingStatus.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => handleViewBooking(booking._id)}
                          disabled={isDetailsLoading}
                          title="View booking details"
                          className="inline-flex items-center justify-center rounded-lg p-2 text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 md:hidden">
              {bookings.map((booking) => (
                <div key={booking._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {booking.bookingReference}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {booking.passengerId?.name || "N/A"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {booking.passengerId?.phone || ""}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                        booking.bookingStatus,
                      )}`}
                    >
                      {booking.bookingStatus.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Trip</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {booking.tripId?.routeSnapshot?.routeName || "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Journey Date</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {booking.tripId?.tripDate || "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Amount</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Payment</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {booking.paymentStatus}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleViewBooking(booking._id)}
                    disabled={isDetailsLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-800 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                  >
                    <Eye size={16} />
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {!isLoading && total > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {(page - 1) * PAGE_SIZE + 1} to{" "}
              {Math.min(page * PAGE_SIZE, total)} of {total} bookings
            </p>

            <div className="flex items-center justify-center gap-1">
              <button
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  onClick={() => setPage(pageNumber)}
                  className={`h-9 min-w-9 rounded-lg px-3 text-sm font-medium ${
                    page === pageNumber
                      ? "bg-blue-900 text-white"
                      : "border border-slate-300 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              <button
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page === totalPages}
                className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {isDetailsLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30">
          <div className="rounded-xl bg-white px-6 py-4 text-sm font-medium text-slate-700 shadow-lg">
            Loading booking details...
          </div>
        </div>
      )}

      <OperatorBookingDetailsModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
};

export default OperatorBookingManagement;

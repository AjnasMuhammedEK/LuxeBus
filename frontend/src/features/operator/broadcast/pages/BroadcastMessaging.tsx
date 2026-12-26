
import { useCallback, useEffect, useState } from "react";
import {
  Radio,
  Bus,
  Users,
  Send,
  RefreshCw,
  LoaderCircle,
  CalendarDays,
  Clock,
} from "lucide-react";
import toast from "react-hot-toast";

import DataTable from "@/components/common/tables/DataTable";
import type { Column } from "@/components/common/tables/DataTable";

import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  TripStatus,
} from "@/types/trip.types";

import { getTrips } from "@/features/operator/trips/service/tripService";

import BroadcastMessageModal from "../components/BroadcastMessageModal";

const PAGE_SIZE = 10;

const extractTripResponse = (response: unknown): ITripListResponse => {
  let current = response;

  for (let depth = 0; depth < 5; depth += 1) {
    if (!current || typeof current !== "object") break;

    const object = current as Record<string, unknown>;

    if (Array.isArray(object.trips)) {
      return {
        trips: object.trips as ITrip[],
        total: Number(object.total ?? 0),
        totalPages: Number(object.totalPages ?? 0),
      };
    }

    current = object.data ?? object.result ?? object.payload;
  }

  return {
    trips: [],
    total: 0,
    totalPages: 0,
  };
};

const formatDateTime = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusStyles: Record<TripStatus, string> = {
  SCHEDULED: "border-blue-200 bg-blue-50 text-blue-700",
  STARTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  COMPLETED: "border-slate-200 bg-slate-100 text-slate-600",
  CANCELLED: "border-red-200 bg-red-50 text-red-700",
};

const BroadcastMessaging = () => {
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [page, setPage] = useState(1);
  const [selectedTrip, setSelectedTrip] = useState<ITrip | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchTrips = useCallback(async () => {
    try {
      setIsLoading(true);
      setHasError(false);

      const params: ITripListQuery = {
        page,
        limit: PAGE_SIZE,
      };

      const response = await getTrips(params);
      const result = extractTripResponse(response);

      setTrips(result.trips);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.error("Failed to fetch trips for broadcast:", error);
      setHasError(true);
      toast.error("Failed to load trips");
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchTrips();
  }, [fetchTrips, refreshKey]);

  const refresh = () => {
    setRefreshKey((previous) => previous + 1);
  };

  const activeTrips = trips.filter(
    (trip) => trip.status === "STARTED",
  ).length;

  const scheduledTrips = trips.filter(
    (trip) => trip.status === "SCHEDULED",
  ).length;

  const totalPassengers = trips.reduce(
    (totalCount, trip) =>
      totalCount +
      trip.seats.filter((seat) => seat.status === "BOOKED").length,
    0,
  );

  const columns: Column<ITrip>[] = [
    {
      key: "route",
      header: "Route Name",
      render: (trip) => (
        <div className="min-w-44">
          <p className="font-semibold text-slate-800">
            {trip.routeSnapshot?.origin?.name ?? "Origin"}
            {" — "}
            {trip.routeSnapshot?.destination?.name ?? "Destination"}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {trip.routeSnapshot?.routeName ?? "Trip route"}
          </p>
        </div>
      ),
    },
    {
      key: "bus",
      header: "Bus No.",
      render: (trip) => (
        <span className="text-sm font-medium text-slate-700">
          {trip.busSnapshot?.registrationNumber ?? "—"}
        </span>
      ),
    },
    {
      key: "departure",
      header: "Departure",
      render: (trip) => (
        <div className="min-w-36">
          <p className="text-sm font-semibold text-slate-700">
            {formatDateTime(trip.departureAt)}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {trip.departureTime}
          </p>
        </div>
      ),
    },
    {
      key: "passengers",
      header: "Passengers",
      render: (trip) => {
        const bookedSeats = trip.seats.filter(
          (seat) => seat.status === "BOOKED",
        ).length;

        return (
          <div className="min-w-20">
            <p className="text-sm font-semibold text-slate-700">
              {bookedSeats} / {trip.seats.length}
            </p>

            <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{
                  width: `${
                    trip.seats.length
                      ? (bookedSeats / trip.seats.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (trip) => (
        <span
          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
            statusStyles[trip.status]
          }`}
        >
          {trip.status}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      render: (trip) => {
        const canBroadcast =
          trip.status === "SCHEDULED" || trip.status === "STARTED";

        return (
          <button
            type="button"
            onClick={() => setSelectedTrip(trip)}
            disabled={!canBroadcast}
            className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#15345c] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Send className="h-3.5 w-3.5" />
            Send Broadcast
          </button>
        );
      },
    },
  ];

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-[#0B1F3A]" />

              <h1 className="text-xl font-bold text-slate-900">
                Broadcast Messaging
              </h1>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Send important updates and announcements to passengers on your trips.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Trips
              </p>

              <Bus className="h-5 w-5 text-blue-700" />
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {total}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Trips
              </p>

              <Radio className="h-5 w-5 text-emerald-600" />
            </div>

            <p className="mt-3 text-2xl font-bold text-emerald-700">
              {activeTrips}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              On this page
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Scheduled Trips
              </p>

              <CalendarDays className="h-5 w-5 text-blue-600" />
            </div>

            <p className="mt-3 text-2xl font-bold text-blue-700">
              {scheduledTrips}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              On this page
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Booked Passengers
              </p>

              <Users className="h-5 w-5 text-violet-600" />
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {totalPassengers.toLocaleString("en-IN")}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              On this page
            </p>
          </div>
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <h2 className="text-sm font-bold text-slate-900">
              Active & Scheduled Trips
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Select a trip to view its broadcast history or send a new message.
            </p>
          </div>

          {hasError && !isLoading ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <p className="text-sm text-slate-500">
                Something went wrong while loading trips.
              </p>

              <button
                type="button"
                onClick={refresh}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Try again
              </button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={trips}
              getRowKey={(trip) => trip._id}
              loading={isLoading}
              loadingMessage="Loading trips..."
              emptyMessage="No trips found."
              minWidth="1050px"
            />
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing {trips.length} of {total} trips
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((previous) => previous - 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs font-medium text-slate-600">
                Page {page} of {Math.max(1, totalPages)}
              </span>

              <button
                type="button"
                disabled={
                  page >= totalPages || totalPages === 0 || isLoading
                }
                onClick={() => setPage((previous) => previous + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>

      <BroadcastMessageModal
        open={!!selectedTrip}
        trip={selectedTrip}
        onClose={() => setSelectedTrip(null)}
      />
    </div>
  );
};

export default BroadcastMessaging;

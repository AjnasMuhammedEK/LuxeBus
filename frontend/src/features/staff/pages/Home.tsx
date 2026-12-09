
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  BusFront,
  RefreshCw,
  Loader2,
  CalendarDays,
} from "lucide-react";
import toast from "react-hot-toast";

import StaffTripCard from "../components/StaffTripCard";
import StaffTripDetailsModal from "../components/StaffTripDetailsModal";

import { getAssignedTrips } from "../services/staffTripService";

import type { IStaffTrip } from "@/types/staffTrip.types";

const PAGE_SIZE = 6;

type TripFilter = "" | "SCHEDULED" | "STARTED";

const getTripDateTime = (trip: IStaffTrip): number => {
  const date = new Date(trip.tripDate);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  const [hours = "0", minutes = "0"] = (
    trip.departureTime || "00:00"
  ).split(":");

  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.getTime();
};

const sortActiveTrips = (trips: IStaffTrip[]): IStaffTrip[] => {
  return [...trips].sort((first, second) => {
    const firstPriority = first.status === "STARTED" ? 0 : 1;
    const secondPriority = second.status === "STARTED" ? 0 : 1;

    if (firstPriority !== secondPriority) {
      return firstPriority - secondPriority;
    }

    return getTripDateTime(first) - getTripDateTime(second);
  });
};

const Home = () => {
  const [trips, setTrips] = useState<IStaffTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [selectedStatus, setSelectedStatus] =
    useState<TripFilter>("");

  const [selectedTripId, setSelectedTripId] = useState<string | null>(
    null,
  );

  const [page, setPage] = useState(1);

  const fetchTrips = useCallback(async () => {
    try {
      setLoading(true);

      const [startedResponse, scheduledResponse] = await Promise.all([
        getAssignedTrips({
          page: 1,
          limit: 100,
          search,
          status: "STARTED",
        }),

        getAssignedTrips({
          page: 1,
          limit: 100,
          search,
          status: "SCHEDULED",
        }),
      ]);

      const combinedTrips = [
        ...startedResponse.trips,
        ...scheduledResponse.trips,
      ];

      const uniqueTrips = Array.from(
        new Map(
          combinedTrips.map((trip) => [trip._id, trip]),
        ).values(),
      );

      const sortedTrips = sortActiveTrips(uniqueTrips);

      setTrips(sortedTrips);
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to fetch trips",
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  // Initial fetch and search-based refresh.
  // Defer execution so state updates do not happen synchronously
  // inside the effect.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchTrips();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [fetchTrips]);

  const filteredTrips = trips.filter((trip) => {
    if (!selectedStatus) {
      return true;
    }

    return trip.status === selectedStatus;
  });

  const total = filteredTrips.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const paginatedTrips = filteredTrips.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const startedTripsCount = trips.filter(
    (trip) => trip.status === "STARTED",
  ).length;

  const scheduledTripsCount = trips.filter(
    (trip) => trip.status === "SCHEDULED",
  ).length;

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: string) => {
    setSelectedStatus(value as TripFilter);
    setPage(1);
  };

  const handleTripsUpdated = async () => {
    await fetchTrips();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#C9A227]">
              STAFF DASHBOARD
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
              My Assigned Trips
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage your active trips and passenger boarding activities.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchTrips()}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Total Active Trips
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#0B1F3A]">
                  {trips.length}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <BusFront size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Started Trips
                </p>
                <h2 className="mt-2 text-3xl font-bold text-amber-600">
                  {startedTripsCount}
                </h2>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                <BusFront size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Scheduled Trips
                </p>
                <h2 className="mt-2 text-3xl font-bold text-blue-700">
                  {scheduledTripsCount}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <CalendarDays size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Search and filter */}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search route or bus number..."
              className="w-full rounded-lg border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(event) => handleStatusChange(event.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B1F3A]"
          >
            <option value="">All Active Trips</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="STARTED">Started</option>
          </select>
        </div>

        {/* Trips */}

        <div className="mt-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {selectedStatus === "SCHEDULED"
                  ? "Scheduled Trips"
                  : selectedStatus === "STARTED"
                    ? "Started Trips"
                    : "Active Trips"}
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Started trips appear first, followed by upcoming scheduled trips.
              </p>
            </div>

            <p className="text-xs text-gray-500">
              {total} trips found
            </p>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <Loader2 className="h-9 w-9 animate-spin text-[#0B1F3A]" />
            </div>
          ) : paginatedTrips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
              <BusFront className="mx-auto h-10 w-10 text-gray-300" />

              <h3 className="mt-4 font-semibold text-gray-800">
                No active trips found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {selectedStatus === "SCHEDULED"
                  ? "You do not have any scheduled trips."
                  : selectedStatus === "STARTED"
                    ? "You do not have any started trips."
                    : "Your scheduled and started trips will appear here."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {paginatedTrips.map((trip) => (
                <StaffTripCard
                  key={trip._id}
                  trip={trip}
                  onView={setSelectedTripId}
                />
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}

        {totalPages > 1 && (
          <div className="mt-7 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={currentPage <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {selectedTripId && (
        <StaffTripDetailsModal
          tripId={selectedTripId}
          onClose={() => setSelectedTripId(null)}
          onUpdated={handleTripsUpdated}
        />
      )}
    </div>
  );
};

export default Home;

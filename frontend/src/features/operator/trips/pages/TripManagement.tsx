
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  Pencil,
  RefreshCw,
  Search,
  CalendarDays,
  Bus,
} from "lucide-react";
import toast from "react-hot-toast";

import DataTable from "@/components/common/tables/DataTable";
import type { Column } from "@/components/common/tables/DataTable";

import type {
  ITrip,
  ITripListQuery,
  ITripListResponse,
  IUpdateTripDTO,
  TripStatus,
} from "@/types/trip.types";

import {
  getTrips,
  updateTripStatus,
  updateTrip,
} from "../service/tripService";

import { getOperatorBuses } from "@/features/operator/fleet/service/busService";
import { getStaffs } from "@/features/operator/staffs/service/staffService";

import TripDetailsModal from "../components/TripDetailsModal";
import EditTripModal from "../components/EditTripModal";

import type {
  ITripBusOption,
  ITripStaffOption,
} from "../components/EditTripModal";

const PAGE_SIZE = 10;

const statusStyles: Record<TripStatus, string> = {
  SCHEDULED: "bg-blue-50 text-blue-700 border-blue-200",
  STARTED: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-green-50 text-green-700 border-green-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

const formatStatus = (status: TripStatus) => {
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

const extractResponseData = (response: unknown): Record<string, unknown> => {
  let current = response;

  for (let depth = 0; depth < 5; depth += 1) {
    if (!current || typeof current !== "object") break;

    const object = current as Record<string, unknown>;

    if (Array.isArray(object.buses) || Array.isArray(object.staff)) {
      return object;
    }

    current = object.data ?? object.result ?? object.payload;
  }

  return {};
};

const TripManagement = () => {
  const [trips, setTrips] = useState<ITrip[]>([]);

  const [selectedTrip, setSelectedTrip] = useState<ITrip | null>(null);
  const [editingTrip, setEditingTrip] = useState<ITrip | null>(null);

  const [buses, setBuses] = useState<ITripBusOption[]>([]);
  const [staffs, setStaffs] = useState<ITripStaffOption[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<TripStatus | "">("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchEditOptions = async () => {
      try {
        const [busResponse, staffResponse] = await Promise.all([
          getOperatorBuses({
            page: 1,
            limit: 100,
            search: "",
            approvalStatus: "APPROVED",
          }),

          getStaffs({
            page: 1,
            limit: 100,
            search: "",
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
        ]);

        if (cancelled) return;

        const busData = extractResponseData(busResponse);
        const staffData = extractResponseData(staffResponse);

        const busList = Array.isArray(busData.buses)
          ? (busData.buses as ITripBusOption[])
          : [];

        const staffList = Array.isArray(staffData.staff)
          ? (staffData.staff as ITripStaffOption[])
          : [];

        setBuses(
          busList.filter((bus) => {
            const details = bus as ITripBusOption & {
              approvalStatus?: string;
              isActive?: boolean;
              isDeleted?: boolean;
            };

            return (
              details.approvalStatus?.toUpperCase() === "APPROVED" &&
              details.isActive === true &&
              details.isDeleted !== true
            );
          }),
        );

        setStaffs(staffList);

        console.log("Loaded buses:", busList);
        console.log("Loaded staff:", staffList);

        console.table(
          staffList.map((staff) => ({
            name: staff.fullName,
            role: staff.role,
            status: staff.status,
            isBlocked: staff.isBlocked,
          })),
        );
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to fetch buses and staffs:", error);
        toast.error("Failed to load bus and staff options");
      }
    };

    void fetchEditOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const loadTrips = async () => {
      try {
        setIsLoading(true);
        setHasError(false);

        const params: ITripListQuery = {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          status: status || undefined,
        };

        const response = await getTrips(params);

        if (cancelled) return;

        const result = extractTripResponse(response);

        setTrips(result.trips);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to fetch trips:", error);

        setHasError(true);
        setTrips([]);
        setTotal(0);
        setTotalPages(0);

        toast.error("Failed to load trips");
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadTrips();

    return () => {
      cancelled = true;
    };
  }, [page, search, startDate, endDate, status, refreshKey]);

  const refresh = () => {
    setRefreshKey((previous) => previous + 1);
  };

  const handleStatusChange = async (
    trip: ITrip,
    nextStatus: TripStatus,
  ) => {
    if (trip.status === nextStatus) return;

    if (trip.status === "COMPLETED" || trip.status === "CANCELLED") {
      toast.error("Completed or cancelled trips cannot be updated");
      return;
    }

    try {
      setIsUpdating(trip._id);

      await updateTripStatus(trip._id, {
        status: nextStatus,
      });

      toast.success("Trip status updated successfully");
      refresh();
    } catch (error) {
      console.error("Failed to update trip status:", error);
      toast.error("Failed to update trip status");
    } finally {
      setIsUpdating(null);
    }
  };

  const handleEditTrip = async (
    tripId: string,
    data: IUpdateTripDTO,
  ) => {
    try {
      await updateTrip(tripId, data);

      toast.success("Trip updated successfully");

      setEditingTrip(null);
      refresh();
    } catch (error) {
      console.error("Failed to update trip:", error);
      toast.error("Failed to update trip");
      throw error;
    }
  };

  const stats = useMemo(
    () => ({
      scheduled: trips.filter((trip) => trip.status === "SCHEDULED").length,
      started: trips.filter((trip) => trip.status === "STARTED").length,
      completed: trips.filter((trip) => trip.status === "COMPLETED").length,
      cancelled: trips.filter((trip) => trip.status === "CANCELLED").length,
    }),
    [trips],
  );

  const columns: Column<ITrip>[] = [
    {
      key: "route",
      header: "Route",
      render: (trip) => (
        <div className="min-w-44">
          <p className="font-semibold text-slate-800">
            {trip.routeSnapshot?.routeName || "Unnamed route"}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {trip.routeSnapshot?.origin?.name || "—"}
            {" → "}
            {trip.routeSnapshot?.destination?.name || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "bus",
      header: "Bus",
      render: (trip) => (
        <div>
          <p className="font-medium text-slate-700">
            {trip.busSnapshot?.registrationNumber || "—"}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {[trip.busSnapshot?.manufacturer, trip.busSnapshot?.model]
              .filter(Boolean)
              .join(" ") || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Trip Date",
      render: (trip) => (
        <span className="whitespace-nowrap font-medium text-slate-700">
          {formatDate(trip.tripDate)}
        </span>
      ),
    },
    {
      key: "departure",
      header: "Departure",
      render: (trip) => (
        <div>
          <p className="font-medium text-slate-700">
            {trip.departureTime || "—"}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {trip.driverSnapshot?.fullName || "No driver"}
          </p>
        </div>
      ),
    },
    {
      key: "price",
      header: "Ticket Price",
      render: (trip) => (
        <span className="whitespace-nowrap font-semibold text-slate-800">
          ₹{Number(trip.ticketPrice || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (trip) => (
        <span
          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
            statusStyles[trip.status]
          }`}
        >
          {formatStatus(trip.status)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (trip) => {
        const isFinal =
          trip.status === "COMPLETED" || trip.status === "CANCELLED";

        return (
          <div className="flex min-w-40 items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTrip(trip)}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
              title="View trip details"
              aria-label="View trip details"
            >
              <Eye className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setEditingTrip(trip)}
              disabled={trip.status !== "SCHEDULED"}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
              title="Edit trip"
              aria-label="Edit trip"
            >
              <Pencil className="h-4 w-4" />
            </button>

            <select
              value={trip.status}
              disabled={isFinal || isUpdating === trip._id}
              onChange={(event) =>
                handleStatusChange(trip, event.target.value as TripStatus)
              }
              className="max-w-36 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
              aria-label="Update trip status"
            >
              <option value="SCHEDULED">Scheduled</option>
              <option value="STARTED">Started</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        );
      },
    },
  ];

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setStatus("");
    setPage(1);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Trip Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View and manage individual trips generated from your trip
              schedules.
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

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Trips
              </p>
              <Bus className="h-5 w-5 text-blue-700" />
            </div>

            <p className="mt-2 text-2xl font-bold text-slate-900">{total}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Scheduled on this page
            </p>

            <p className="mt-2 text-2xl font-bold text-blue-700">
              {stats.scheduled}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Started on this page
            </p>

            <p className="mt-2 text-2xl font-bold text-amber-600">
              {stats.started}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Completed on this page
            </p>

            <p className="mt-2 text-2xl font-bold text-green-700">
              {stats.completed}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-sm font-bold text-slate-900">All Trips</h2>

            <p className="mt-1 text-xs text-slate-500">
              Search, filter and manage your individual trips.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search route, bus, staff..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="date"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                aria-label="Start date"
              />
            </div>

            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                aria-label="End date"
              />
            </div>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as TripStatus | "");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="STARTED">Started</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {(startDate || endDate || status || searchInput) && (
            <div className="flex justify-end px-5 pt-3">
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Clear filters
              </button>
            </div>
          )}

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
              emptyMessage="No trips found. Create a trip schedule to generate individual trips."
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
                disabled={page >= totalPages || totalPages === 0 || isLoading}
                onClick={() => setPage((previous) => previous + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      <TripDetailsModal
        open={!!selectedTrip}
        trip={selectedTrip}
        onClose={() => setSelectedTrip(null)}
      />

      <EditTripModal
        open={!!editingTrip}
        trip={editingTrip}
        buses={buses}
        staffs={staffs}
        onClose={() => setEditingTrip(null)}
        onSave={handleEditTrip}
      />
    </div>
  );
};

export default TripManagement;

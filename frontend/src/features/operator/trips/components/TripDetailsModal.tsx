
import type { ITrip } from "@/types/trip.types";

interface TripDetailsModalProps {
  open: boolean;
  trip: ITrip | null;
  onClose: () => void;
}

interface DetailProps {
  label: string;
  value?: string | number | null;
}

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

const Detail = ({ label, value }: DetailProps) => (
  <div>
    <p className="text-xs font-medium text-slate-400">{label}</p>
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
  if (!open || !trip) return null;

  const availableSeats =
    trip.seats?.filter((seat) => seat.status === "AVAILABLE").length ?? 0;

  const bookedSeats =
    trip.seats?.filter((seat) => seat.status === "BOOKED").length ?? 0;

  const lockedSeats =
    trip.seats?.filter((seat) => seat.status === "LOCKED").length ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Trip Details
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Complete information about this trip
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 p-6">
          <section className="rounded-xl bg-blue-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
              Route
            </p>

            <h3 className="mt-2 text-lg font-bold text-slate-900">
              {trip.routeSnapshot?.routeName || "Unnamed route"}
            </h3>

            <p className="mt-2 text-sm font-medium text-slate-700">
              {trip.routeSnapshot?.origin?.name || "—"}
              {" → "}
              {trip.routeSnapshot?.destination?.name || "—"}
            </p>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              Journey Information
            </h3>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Detail
                label="Trip Date"
                value={formatDate(trip.tripDate)}
              />

              <Detail
                label="Departure Time"
                value={trip.departureTime}
              />

              <Detail
                label="Departure"
                value={formatDateTime(trip.departureAt)}
              />

              <Detail
                label="Arrival"
                value={formatDateTime(trip.arrivalAt)}
              />

              <Detail
                label="Ticket Price"
                value={`₹${Number(trip.ticketPrice).toLocaleString("en-IN")}`}
              />

              <Detail
                label="Trip Status"
                value={formatStatus(trip.status)}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              Bus Information
            </h3>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Detail
                label="Registration Number"
                value={trip.busSnapshot?.registrationNumber}
              />

              <Detail
                label="Manufacturer"
                value={trip.busSnapshot?.manufacturer}
              />

              <Detail
                label="Model"
                value={trip.busSnapshot?.model}
              />

              <Detail
                label="Bus Type"
                value={trip.busSnapshot?.busType}
              />

              <Detail
                label="Seat Capacity"
                value={String(
                  trip.busSnapshot?.seatLayoutSnapshot?.totalCapacity ?? 0,
                )}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              Staff Information
            </h3>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Detail
                label="Driver"
                value={trip.driverSnapshot?.fullName}
              />

              <Detail
                label="Driver Phone"
                value={trip.driverSnapshot?.phone}
              />

              <Detail
                label="Conductor"
                value={trip.conductorSnapshot?.fullName}
              />

              <Detail
                label="Conductor Phone"
                value={trip.conductorSnapshot?.phone}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              Seat Availability
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-green-100 bg-green-50 p-4">
                <p className="text-xs text-green-700">Available</p>
                <p className="mt-1 text-2xl font-bold text-green-800">
                  {availableSeats}
                </p>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-xs text-blue-700">Booked</p>
                <p className="mt-1 text-2xl font-bold text-blue-800">
                  {bookedSeats}
                </p>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-xs text-amber-700">Locked</p>
                <p className="mt-1 text-2xl font-bold text-amber-800">
                  {lockedSeats}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TripDetailsModal;


import { useMemo, useState } from "react";
import {
  X,
  Bus,
  User,
  Clock,
  IndianRupee,
  Loader2,
} from "lucide-react";

import type { ITrip, IUpdateTripDTO } from "@/types/trip.types";

export interface ITripBusOption {
  _id: string;
  manufacturer: string;
  model: string;
  registrationNumber: string;
  approvalStatus?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface ITripStaffOption {
  _id: string;
  fullName: string;
  role: string;
  status: string;
  isBlocked: boolean;
}

interface EditTripModalProps {
  open: boolean;
  trip: ITrip | null;
  buses: ITripBusOption[];
  staffs: ITripStaffOption[];
  onClose: () => void;
  onSave: (tripId: string, data: IUpdateTripDTO) => Promise<void>;
}

interface EditTripFormProps {
  trip: ITrip;
  buses: ITripBusOption[];
  staffs: ITripStaffOption[];
  onClose: () => void;
  onSave: (tripId: string, data: IUpdateTripDTO) => Promise<void>;
}

const normalizeValue = (value?: string) =>
  (value || "")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-");

const getTime = (value?: string) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
};

const EditTripForm = ({
  trip,
  buses,
  staffs,
  onClose,
  onSave,
}: EditTripFormProps) => {
  const initialPrice = Number(trip.ticketPrice ?? 0);

  const [formData, setFormData] = useState<IUpdateTripDTO>(() => ({
    busId: trip.busId,
    driverId: trip.driverId,
    conductorId: trip.conductorId,
    departureTime: trip.departureTime || "",
    arrivalTime: getTime(trip.arrivalAt),
    ticketPrice: initialPrice,
  }));

  const [ticketPriceInput, setTicketPriceInput] = useState(() =>
    trip.ticketPrice !== undefined && trip.ticketPrice !== null
      ? String(trip.ticketPrice)
      : "",
  );

  const [isSaving, setIsSaving] = useState(false);

  const availableDrivers = useMemo(
    () =>
      staffs.filter(
        (staff) =>
          normalizeValue(staff.role) === "driver" &&
          !staff.isBlocked,
      ),
    [staffs],
  );

  const availableConductors = useMemo(
    () =>
      staffs.filter(
        (staff) =>
          normalizeValue(staff.role) === "conductor" &&
          !staff.isBlocked,
      ),
    [staffs],
  );

  const handleChange = (
    field: keyof IUpdateTripDTO,
    value: string | number,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleTicketPriceChange = (value: string) => {
    setTicketPriceInput(value);
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!formData.busId) return;

    if (!formData.driverId || !formData.conductorId) return;

    if (formData.driverId === formData.conductorId) return;

    if (!formData.departureTime || !formData.arrivalTime) return;

    const ticketPrice = Number(ticketPriceInput);

    if (
      ticketPriceInput.trim() === "" ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice <= 0
    ) {
      return;
    }

    const updatedData: IUpdateTripDTO = {
      ...formData,
      ticketPrice,
    };

    try {
      setIsSaving(true);

      console.log("Ticket Price Input:", ticketPriceInput);
      console.log("Ticket Price Payload:", updatedData.ticketPrice);
      console.log("Complete Update Payload:", updatedData);

      await onSave(trip._id, updatedData);

      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Edit Trip
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Update bus, staff and trip details
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-5 p-6">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Trip route
              </p>

              <p className="mt-2 font-semibold text-slate-800">
                {trip.routeSnapshot?.origin?.name}
                {" → "}
                {trip.routeSnapshot?.destination?.name}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {trip.tripDate}
              </p>
            </div>

            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <Bus className="h-4 w-4" />
                  Select Bus
                </span>
              </label>

              <select
                required
                value={formData.busId}
                onChange={(event) =>
                  handleChange("busId", event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select a bus</option>

                {buses.map((bus) => (
                  <option key={bus._id} value={bus._id}>
                    {bus.registrationNumber} - {bus.manufacturer}{" "}
                    {bus.model}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Select Driver
                  </span>
                </label>

                <select
                  required
                  value={formData.driverId}
                  onChange={(event) =>
                    handleChange("driverId", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Select driver</option>

                  {availableDrivers.map((staff) => (
                    <option key={staff._id} value={staff._id}>
                      {staff.fullName}
                    </option>
                  ))}
                </select>

                {availableDrivers.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-600">
                    No drivers found.
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Select Conductor
                  </span>
                </label>

                <select
                  required
                  value={formData.conductorId}
                  onChange={(event) =>
                    handleChange("conductorId", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Select conductor</option>

                  {availableConductors.map((staff) => (
                    <option key={staff._id} value={staff._id}>
                      {staff.fullName}
                    </option>
                  ))}
                </select>

                {availableConductors.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-600">
                    No conductors found.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Departure Time
                  </span>
                </label>

                <input
                  type="time"
                  required
                  value={formData.departureTime}
                  onChange={(event) =>
                    handleChange("departureTime", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Arrival Time
                  </span>
                </label>

                <input
                  type="time"
                  required
                  value={formData.arrivalTime}
                  onChange={(event) =>
                    handleChange("arrivalTime", event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <IndianRupee className="h-4 w-4" />
                  Ticket Price
                </span>
              </label>

              <input
                type="number"
                required
                min="1"
                step="any"
                value={ticketPriceInput}
                onChange={(event) =>
                  handleTicketPriceChange(event.target.value)
                }
                placeholder="Enter ticket price"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              {isSaving ? "Updating..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EditTripModal = ({
  open,
  trip,
  buses,
  staffs,
  onClose,
  onSave,
}: EditTripModalProps) => {
  if (!open || !trip) return null;

  return (
    <EditTripForm
      key={trip._id}
      trip={trip}
      buses={buses}
      staffs={staffs}
      onClose={onClose}
      onSave={onSave}
    />
  );
};

export default EditTripModal;

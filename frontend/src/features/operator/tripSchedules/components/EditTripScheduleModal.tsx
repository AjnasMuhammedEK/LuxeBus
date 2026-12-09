
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X, Loader2, CalendarDays, Save } from "lucide-react";
import toast from "react-hot-toast";

import { updateTripSchedule } from "../service/tripScheduleService";
import { getOperatorRoutes } from "../../routes/service/routeService";

import {
  tripScheduleSchema,
  type TripScheduleFormValues,
} from "../validation/tripScheduleSchema";

import type {
  ITripSchedule,
  IUpdateTripScheduleDTO,
} from "@/types/tripSchedule.types";

import type { IRoute } from "@/types/route.types";

interface IBusOption {
  _id: string;
  registrationNumber: string;
  manufacturer: string;
  model: string;
}

interface IStaffOption {
  _id: string;
  fullName: string;
}

interface EditTripScheduleModalProps {
  open: boolean;
  schedule: ITripSchedule | null;
  onClose: () => void;
  onUpdated: () => void;
  buses: IBusOption[];
  drivers: IStaffOption[];
  conductors: IStaffOption[];
}

const defaultValues: TripScheduleFormValues = {
  routeId: "",
  busId: "",
  driverId: "",
  conductorId: "",
  departureTime: "",
  tripDates: [],
  ticketPrice: 0,
};

const getReferenceId = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && value !== null && "_id" in value) {
    const id = value._id;

    return typeof id === "string" ? id : "";
  }

  return "";
};

const formatDate = (date: string): string => {
  const [year, month, day] = date.split("-");

  return `${day}-${month}-${year}`;
};

const EditTripScheduleModal = ({
  open,
  schedule,
  onClose,
  onUpdated,
  buses,
  drivers,
  conductors,
}: EditTripScheduleModalProps) => {
  const [routes, setRoutes] = useState<IRoute[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TripScheduleFormValues>({
    resolver: zodResolver(tripScheduleSchema),
    defaultValues,
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const fetchRoutes = async () => {
      try {
        setLoadingRoutes(true);

        const response = await getOperatorRoutes({
          page: 1,
          limit: 100,
        });

        const routeData =
          response?.data?.routes ??
          response?.routes ??
          response?.data ??
          [];

        if (!cancelled && Array.isArray(routeData)) {
          setRoutes(routeData);
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load routes");
        }
      } finally {
        if (!cancelled) {
          setLoadingRoutes(false);
        }
      }
    };

    void fetchRoutes();

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !schedule) return;

    reset({
      routeId: getReferenceId(schedule.routeId),
      busId: getReferenceId(schedule.busId),
      driverId: getReferenceId(schedule.driverId),
      conductorId: getReferenceId(schedule.conductorId),
      departureTime: schedule.departureTime,
      tripDates: schedule.tripDates ?? [],
      ticketPrice: schedule.ticketPrice,
    });
  }, [open, schedule, reset]);

  const handleClose = () => {
    if (isSubmitting) return;

    reset(defaultValues);
    onClose();
  };

  const onSubmit = async (values: TripScheduleFormValues) => {
    if (!schedule?._id) {
      toast.error("Schedule not found");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: IUpdateTripScheduleDTO = {
        routeId: values.routeId,
        busId: values.busId,
        driverId: values.driverId,
        conductorId: values.conductorId,
        departureTime: values.departureTime,
        ticketPrice: values.ticketPrice,
      };

      await updateTripSchedule(schedule._id, payload);

      toast.success("Trip schedule updated successfully");

      reset(defaultValues);
      onUpdated();
      onClose();
    } catch (error) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      toast.error(
        apiError.response?.data?.message ??
          "Failed to update trip schedule",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open || !schedule) return null;

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700";

  const errorClass = "mt-1 text-xs text-red-500";

  const loadingOptions = loadingRoutes;
  const tripDates = schedule.tripDates ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <CalendarDays size={20} />
              </div>

              <h2 className="text-lg font-semibold text-gray-900">
                Edit Trip Schedule
              </h2>
            </div>

            <p className="mt-1 text-sm text-gray-500">
              Update your trip schedule information.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="overflow-y-auto px-5 py-5 sm:px-6">
            {loadingOptions ? (
              <div className="flex min-h-60 flex-col items-center justify-center gap-3 text-gray-500">
                <Loader2 className="animate-spin" size={28} />
                <p className="text-sm">Loading routes...</p>
              </div>
            ) : (
              <div className="space-y-6">
                <section>
                  <h3 className="mb-4 text-sm font-semibold text-gray-900">
                    Trip Information
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Route *</label>

                      <select
                        {...register("routeId")}
                        className={inputClass}
                        disabled={isSubmitting}
                      >
                        <option value="">Select route</option>

                        {routes.map((route) => (
                          <option key={route._id} value={route._id}>
                            {route.routeName}
                          </option>
                        ))}
                      </select>

                      {errors.routeId && (
                        <p className={errorClass}>
                          {errors.routeId.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Bus *</label>

                      <select
                        {...register("busId")}
                        className={inputClass}
                        disabled={isSubmitting}
                      >
                        <option value="">Select bus</option>

                        {buses.map((bus) => (
                          <option key={bus._id} value={bus._id}>
                            {bus.registrationNumber} - {bus.manufacturer}{" "}
                            {bus.model}
                          </option>
                        ))}
                      </select>

                      {errors.busId && (
                        <p className={errorClass}>
                          {errors.busId.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Driver *</label>

                      <select
                        {...register("driverId")}
                        className={inputClass}
                        disabled={isSubmitting}
                      >
                        <option value="">Select driver</option>

                        {drivers.map((driver) => (
                          <option key={driver._id} value={driver._id}>
                            {driver.fullName}
                          </option>
                        ))}
                      </select>

                      {errors.driverId && (
                        <p className={errorClass}>
                          {errors.driverId.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Conductor *</label>

                      <select
                        {...register("conductorId")}
                        className={inputClass}
                        disabled={isSubmitting}
                      >
                        <option value="">Select conductor</option>

                        {conductors.map((conductor) => (
                          <option key={conductor._id} value={conductor._id}>
                            {conductor.fullName}
                          </option>
                        ))}
                      </select>

                      {errors.conductorId && (
                        <p className={errorClass}>
                          {errors.conductorId.message}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                <div className="border-t border-gray-100" />

                <section>
                  <h3 className="mb-4 text-sm font-semibold text-gray-900">
                    Schedule Timing
                  </h3>

                  <div className="max-w-sm">
                    <label className={labelClass}>
                      Departure Time *
                    </label>

                    <input
                      type="time"
                      {...register("departureTime")}
                      className={inputClass}
                      disabled={isSubmitting}
                    />

                    {errors.departureTime && (
                      <p className={errorClass}>
                        {errors.departureTime.message}
                      </p>
                    )}
                  </div>
                </section>

                <div className="border-t border-gray-100" />

                <section>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Selected Trip Dates
                    </h3>

                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {tripDates.length} Dates
                    </span>
                  </div>

                  <p className="mb-4 text-xs text-gray-500">
                    These dates are already associated with generated trips.
                    They cannot be changed from this edit screen.
                  </p>

                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                    {tripDates.length === 0 ? (
                      <p className="py-3 text-center text-sm text-gray-500">
                        No trip dates available.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {tripDates.map((date) => (
                          <div
                            key={date}
                            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-gray-700"
                          >
                            <CalendarDays
                              size={15}
                              className="text-blue-600"
                            />

                            <span>{formatDate(date)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <div className="border-t border-gray-100" />

                <section>
                  <h3 className="mb-4 text-sm font-semibold text-gray-900">
                    Ticket Pricing
                  </h3>

                  <div className="max-w-sm">
                    <label className={labelClass}>
                      Ticket Price (₹) *
                    </label>

                    <input
                      type="number"
                      min="1"
                      max="100000"
                      step="0.01"
                      placeholder="Enter ticket price"
                      {...register("ticketPrice", {
                        valueAsNumber: true,
                      })}
                      className={inputClass}
                      disabled={isSubmitting}
                    />

                    {errors.ticketPrice && (
                      <p className={errorClass}>
                        {errors.ticketPrice.message}
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || loadingOptions}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Update Schedule
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTripScheduleModal;

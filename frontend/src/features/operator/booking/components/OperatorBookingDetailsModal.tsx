
import {
  X,
  UserRound,
  BusFront,
  CalendarDays,
  CreditCard,
  Ticket,
  UserCheck,
} from "lucide-react";

import type { IOperatorBooking } from "@/types/operatorBooking.types";

interface OperatorBookingDetailsModalProps {
  booking: IOperatorBooking | null;
  onClose: () => void;
}

const formatDate = (date: string | null) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

const getStatusStyle = (status: string) => {
  switch (status) {
    case "CONFIRMED":
    case "SUCCESS":
    case "VALID":
    case "BOARDED":
      return "bg-green-100 text-green-700";

    case "PENDING":
    case "PENDING_PAYMENT":
      return "bg-yellow-100 text-yellow-700";

    case "CANCELLED":
    case "FAILED":
    case "PAYMENT_FAILED":
    case "EXPIRED":
      return "bg-red-100 text-red-700";

    default:
      return "bg-slate-100 text-slate-700";
  }
};

const OperatorBookingDetailsModal = ({
  booking,
  onClose,
}: OperatorBookingDetailsModalProps) => {
  if (!booking) return null;

  const trip = booking.tripId;
  const passenger = booking.passengerId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Booking Details
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {booking.bookingReference}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                booking.bookingStatus,
              )}`}
            >
              {booking.bookingStatus.replaceAll("_", " ")}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                booking.paymentStatus,
              )}`}
            >
              Payment: {booking.paymentStatus}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                booking.ticketStatus,
              )}`}
            >
              Ticket: {booking.ticketStatus}
            </span>
          </div>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <UserRound size={18} />
              Passenger Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Name</p>
                <p className="mt-1 font-medium text-slate-800">
                  {passenger?.name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="mt-1 font-medium text-slate-800">
                  {passenger?.phone || "N/A"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Email</p>
                <p className="mt-1 break-all font-medium text-slate-800">
                  {passenger?.email || "N/A"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <BusFront size={18} />
              Trip Details
            </h3>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500">Route</p>
                <p className="mt-1 font-medium text-slate-800">
                  {trip?.routeSnapshot?.origin?.name || "N/A"} →{" "}
                  {trip?.routeSnapshot?.destination?.name || "N/A"}
                </p>
                <p className="text-sm text-slate-500">
                  {trip?.routeSnapshot?.routeName || ""}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Journey Date</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.tripDate || "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Departure Time</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.departureTime || "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Bus</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.busSnapshot
                      ? `${trip.busSnapshot.manufacturer} ${trip.busSnapshot.model}`
                      : "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Registration Number</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.busSnapshot?.registrationNumber || "N/A"}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Driver</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.driverSnapshot?.fullName || "N/A"}
                  </p>
                  <p className="text-sm text-slate-500">
                    {trip?.driverSnapshot?.phone || ""}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Conductor</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {trip?.conductorSnapshot?.fullName || "N/A"}
                  </p>
                  <p className="text-sm text-slate-500">
                    {trip?.conductorSnapshot?.phone || ""}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <Ticket size={18} />
              Seat Details
            </h3>

            <div className="space-y-3">
              {booking.seats.map((seat) => (
                <div
                  key={seat.seatId}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      Seat {seat.seatNumber}
                    </p>
                    <p className="text-xs text-slate-500">{seat.type}</p>
                  </div>

                  <p className="font-semibold text-slate-800">
                    {formatCurrency(seat.fare)}
                  </p>
                </div>
              ))}

              <div className="flex justify-between border-t pt-3">
                <span className="font-semibold text-slate-700">
                  Total Amount
                </span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <CreditCard size={18} />
              Payment Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Payment Gateway</p>
                <p className="mt-1 font-medium text-slate-800">
                  {booking.payment?.gateway || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Payment Status</p>
                <p className="mt-1 font-medium text-slate-800">
                  {booking.paymentStatus}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Payment ID</p>
                <p className="mt-1 break-all font-medium text-slate-800">
                  {booking.payment?.razorpayPaymentId || "N/A"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Order ID</p>
                <p className="mt-1 break-all font-medium text-slate-800">
                  {booking.payment?.razorpayOrderId || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Paid At</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(booking.payment?.paidAt || null)}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <UserCheck size={18} />
              Check-in Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Checked In By</p>
                <p className="mt-1 font-medium text-slate-800">
                  {booking.checkedInBy?.fullName || "Not checked in"}
                </p>

                {booking.checkedInBy?.phone && (
                  <p className="text-sm text-slate-500">
                    {booking.checkedInBy.phone}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-slate-500">Checked In At</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(booking.checkedInAt)}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <CalendarDays size={18} />
              Booking Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Booking Reference</p>
                <p className="mt-1 font-medium text-slate-800">
                  {booking.bookingReference}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Booked At</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(booking.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Confirmed At</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(booking.confirmedAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Expires At</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(booking.expiresAt)}
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 border-t bg-white px-6 py-4 text-right">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default OperatorBookingDetailsModal;

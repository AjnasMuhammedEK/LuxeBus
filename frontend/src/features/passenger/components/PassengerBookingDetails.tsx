
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BusFront,
  CalendarDays,
  Clock,
  Ticket,
  X,
  Building2,
  CreditCard,
  MapPin,
  AlertTriangle,
  Loader2,
  Ban,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import type {
  IPassengerBooking,
  IPassengerBookingListItem,
  BookingStatus,
  PaymentStatus,
  TicketStatus,
  RefundStatus,
} from "@/types/passengerTrip.types";

import { cancelPassengerBooking } from "../services/passengerTripService";

interface PassengerBookingDetailsProps {
  booking: IPassengerBookingListItem | null;
  onClose: () => void;
  onBookingUpdated?: () => Promise<void> | void;
}

interface CancellationResultState {
  bookingId: string;
  booking: IPassengerBooking;
}

interface CancelErrorState {
  bookingId: string;
  message: string;
}

const PassengerBookingDetails = ({
  booking,
  onClose,
  onBookingUpdated,
}: PassengerBookingDetailsProps) => {
  const navigate = useNavigate();

  const [cancelConfirmationBookingId, setCancelConfirmationBookingId] =
    useState<string | null>(null);

  const [isCancelling, setIsCancelling] = useState(false);

  const [cancellationReason, setCancellationReason] = useState("");

  const [cancelError, setCancelError] = useState<CancelErrorState | null>(
    null,
  );

  const [cancellationResult, setCancellationResult] =
    useState<CancellationResultState | null>(null);

  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  if (!booking) {
    return null;
  }

  const activeCancellationResult =
    cancellationResult?.bookingId === booking._id
      ? cancellationResult.booking
      : null;

  const showCancelConfirmation =
    cancelConfirmationBookingId === booking._id;

  const currentCancelError =
    cancelError?.bookingId === booking._id ? cancelError.message : "";

  const trimmedCancellationReason = cancellationReason.trim();

  const isCancellationReasonValid =
    trimmedCancellationReason.length >= 5 &&
    trimmedCancellationReason.length <= 500;

  const savedCancellationReason =
    activeCancellationResult?.cancellationReason ??
    booking.cancellationReason ??
    null;

  const currentBookingStatus: BookingStatus =
    activeCancellationResult?.bookingStatus ?? booking.bookingStatus;

  const currentPaymentStatus: PaymentStatus =
    activeCancellationResult?.paymentStatus ?? booking.paymentStatus;

  const currentTicketStatus: TicketStatus =
    activeCancellationResult?.ticketStatus ?? booking.ticketStatus;

  const currentRefundStatus: RefundStatus | undefined =
    activeCancellationResult?.refund?.status ?? booking.refund?.status;

  const departureTimestamp = new Date(
    booking.tripId.departureAt,
  ).getTime();

  const hasValidDepartureTime = Number.isFinite(departureTimestamp);

  const remainingTime =
    currentTime !== null && hasValidDepartureTime
      ? departureTimestamp - currentTime
      : Number.NEGATIVE_INFINITY;

  const has24HoursRemaining =
    currentTime !== null &&
    hasValidDepartureTime &&
    remainingTime >= 24 * 60 * 60 * 1000;

  const isScheduledTrip = booking.tripId.status === "SCHEDULED";

  const canCancel =
    currentBookingStatus === "CONFIRMED" &&
    currentPaymentStatus === "SUCCESS" &&
    currentTicketStatus === "VALID" &&
    isScheduledTrip &&
    has24HoursRemaining &&
    (!currentRefundStatus || currentRefundStatus === "NONE");

  const isCancellationPending =
    currentBookingStatus === "CANCELLATION_PENDING" ||
    currentRefundStatus === "INITIATING" ||
    currentRefundStatus === "PENDING" ||
    currentRefundStatus === "UNKNOWN";

  const isCancelled = currentBookingStatus === "CANCELLED";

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

  const handleViewTicket = () => {
    onClose();
    navigate(`/ticket/${booking._id}`);
  };

  const handleCancelBooking = async () => {
    if (isCancelling || !isCancellationReasonValid) {
      return;
    }

    const bookingId = booking._id;

    try {
      setIsCancelling(true);
      setCancelError(null);

      const updatedBooking = await cancelPassengerBooking(
        bookingId,
        trimmedCancellationReason,
      );

      setCancellationResult({
        bookingId,
        booking: updatedBooking,
      });

      setCancelConfirmationBookingId(null);
      setCancellationReason("");

      if (onBookingUpdated) {
        await onBookingUpdated();
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to cancel booking. Please try again.";

      setCancelError({
        bookingId,
        message,
      });

      setCancelConfirmationBookingId(null);
    } finally {
      setIsCancelling(false);
    }
  };

  const getCancellationMessage = () => {
    if (isCancelled) {
      return "This booking has been cancelled.";
    }

    if (currentRefundStatus === "PROCESSED") {
      return "Your refund has been processed successfully.";
    }

    if (currentRefundStatus === "FAILED") {
      return "Your refund could not be processed. Please contact support.";
    }

    if (isCancellationPending) {
      return "Your cancellation request is being processed. Your refund status will be updated once Razorpay confirms it.";
    }

    if (currentTicketStatus === "BOARDED") {
      return "This ticket has already been used for boarding and cannot be cancelled.";
    }

    if (!isScheduledTrip) {
      return "Cancellation is unavailable because this trip is no longer scheduled.";
    }

    if (!hasValidDepartureTime) {
      return "Departure information is unavailable. Please contact support.";
    }

    if (currentTime === null) {
      return "Checking cancellation availability...";
    }

    if (!has24HoursRemaining) {
      return "Cancellation is available only at least 24 hours before departure.";
    }

    return "";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A]">
              Booking Details
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {booking.bookingReference}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-gray-100 p-2 text-gray-600 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label="Close booking details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-gray-500">
              Booking status
            </span>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                currentBookingStatus,
              )}`}
            >
              {currentBookingStatus.replaceAll("_", " ")}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <MapPin size={18} className="text-[#C9A227]" />
              Journey Details
            </div>

            <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                <p className="text-lg font-bold text-gray-900">
                  {booking.tripId.routeSnapshot.origin.name}
                </p>
                <p className="mt-1 text-xs text-gray-400">From</p>
              </div>

              <BusFront size={22} className="text-[#C9A227]" />

              <div className="text-right">
                <p className="text-lg font-bold text-gray-900">
                  {booking.tripId.routeSnapshot.destination.name}
                </p>
                <p className="mt-1 text-xs text-gray-400">To</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <CalendarDays size={19} className="mt-1 text-[#C9A227]" />
              <div>
                <p className="text-xs text-gray-400">Departure date</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatDate(booking.tripId.departureAt)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock size={19} className="mt-1 text-[#C9A227]" />
              <div>
                <p className="text-xs text-gray-400">Departure time</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {booking.tripId.departureTime}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 size={19} className="mt-1 text-[#C9A227]" />
              <div>
                <p className="text-xs text-gray-400">Travel operator</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {booking.operatorId.legalEntityName}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <BusFront size={19} className="mt-1 text-[#C9A227]" />
              <div>
                <p className="text-xs text-gray-400">Bus</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {[
                    booking.tripId.busSnapshot.manufacturer,
                    booking.tripId.busSnapshot.model,
                  ]
                    .filter(Boolean)
                    .join(" ") || "Bus details unavailable"}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {booking.tripId.busSnapshot.registrationNumber || "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-5">
            <h3 className="font-bold text-gray-900">Seat Details</h3>

            <div className="mt-3 overflow-hidden rounded-lg border border-gray-200">
              <div className="grid grid-cols-3 bg-slate-50 px-4 py-3 text-xs font-semibold text-gray-500">
                <span>Seat</span>
                <span>Type</span>
                <span className="text-right">Fare</span>
              </div>

              {booking.seats.map((seat) => (
                <div
                  key={seat.seatId}
                  className="grid grid-cols-3 border-t border-gray-100 px-4 py-3 text-sm"
                >
                  <span className="font-bold text-[#0B1F3A]">
                    {seat.seatNumber}
                  </span>
                  <span className="text-gray-600">{seat.type}</span>
                  <span className="text-right font-semibold text-gray-900">
                    ₹{seat.fare.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-200 pt-5">
            <h3 className="font-bold text-gray-900">Payment Details</h3>

            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CreditCard size={18} />
                  Payment status
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                    currentPaymentStatus,
                  )}`}
                >
                  {currentPaymentStatus}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="text-sm font-semibold text-gray-600">
                  Total amount
                </span>

                <span className="text-xl font-extrabold text-[#0B1F3A]">
                  ₹{booking.totalAmount.toLocaleString("en-IN")}
                </span>
              </div>

              {currentRefundStatus && currentRefundStatus !== "NONE" && (
                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                  <span className="text-sm font-semibold text-gray-600">
                    Refund status
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                      currentRefundStatus,
                    )}`}
                  >
                    {currentRefundStatus}
                  </span>
                </div>
              )}

              {activeCancellationResult?.refund?.amount ? (
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Refund amount
                  </span>
                  <span className="font-bold text-gray-900">
                    ₹
                    {activeCancellationResult.refund.amount.toLocaleString(
                      "en-IN",
                    )}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          {currentBookingStatus === "CONFIRMED" &&
            currentPaymentStatus === "SUCCESS" &&
            currentTicketStatus === "VALID" &&
            booking.ticketQrToken && (
              <div className="border-t border-gray-200 pt-5">
                <div className="rounded-xl border border-gray-200 bg-white p-6 text-center">
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Boarding QR Code
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Show this QR code during boarding
                  </p>

                  <div className="mt-5 flex justify-center">
                    <div className="rounded-xl border border-gray-200 bg-white p-3">
                      <QRCodeSVG
                        value={booking.ticketQrToken}
                        size={200}
                        level="H"
                        includeMargin
                      />
                    </div>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-gray-500">
                    {booking.bookingReference}
                  </p>

                  <span className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    Valid Ticket
                  </span>
                </div>
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-gray-400">Ticket status</p>
              <p className="mt-1 text-sm font-semibold text-gray-800">
                {currentTicketStatus}
              </p>
            </div>

            {currentBookingStatus === "CONFIRMED" &&
              currentPaymentStatus === "SUCCESS" &&
              ["VALID", "BOARDED"].includes(currentTicketStatus) && (
                <button
                  type="button"
                  onClick={handleViewTicket}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2.5 text-sm font-bold text-[#0B1F3A] transition hover:bg-amber-500"
                >
                  <Ticket size={17} />
                  View E-Ticket
                </button>
              )}
          </div>

          {(canCancel ||
            isCancellationPending ||
            isCancelled ||
            currentRefundStatus === "FAILED") && (
            <div className="border-t border-gray-200 pt-5">
              {canCancel && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                  <h3 className="font-bold text-gray-900">
                    Cancel this booking?
                  </h3>

                  <p className="mt-2 text-sm text-gray-600">
                    You can cancel this booking because more than 24 hours
                    remain before departure. Your refund will be processed
                    through the original payment method.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setCancelError(null);
                      setCancellationReason("");
                      setCancelConfirmationBookingId(booking._id);
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
                  >
                    <Ban size={17} />
                    Cancel Booking
                  </button>
                </div>
              )}

              {isCancellationPending && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <Loader2 size={18} className="animate-spin" />
                    Cancellation in progress
                  </div>

                  <p className="mt-2 text-sm text-amber-800">
                    {getCancellationMessage()}
                  </p>
                </div>
              )}

              {isCancelled && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="font-bold text-gray-800">
                    Booking cancelled
                  </p>
                  <p className="mt-2 text-sm text-gray-600">
                    {getCancellationMessage()}
                  </p>
                </div>
              )}

              {currentRefundStatus === "FAILED" && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="font-bold text-red-800">Refund failed</p>
                  <p className="mt-2 text-sm text-red-700">
                    {getCancellationMessage()}
                  </p>
                </div>
              )}

              {savedCancellationReason && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Cancellation reason
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {savedCancellationReason}
                  </p>
                </div>
              )}
            </div>
          )}

          {!canCancel &&
            !isCancellationPending &&
            !isCancelled &&
            currentRefundStatus !== "FAILED" &&
            currentBookingStatus === "CONFIRMED" && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    size={18}
                    className="mt-0.5 shrink-0 text-gray-500"
                  />
                  <p className="text-sm text-gray-600">
                    {getCancellationMessage()}
                  </p>
                </div>
              </div>
            )}

          {currentCancelError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {currentCancelError}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-gray-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Close
          </button>
        </div>

        {showCancelConfirmation && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-[#0B1F3A]/70 backdrop-blur-sm sm:items-center sm:p-4">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="cancel-booking-title"
              className="mt-auto w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:my-auto sm:rounded-3xl"
            >
              <div className="h-1.5 bg-red-600" />

              <div className="p-5 sm:p-6">
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600 ring-8 ring-red-50">
                    <AlertTriangle size={30} />
                  </div>

                  <h3
                    id="cancel-booking-title"
                    className="mt-5 text-xl font-bold text-[#0B1F3A]"
                  >
                    Confirm Cancellation
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Are you sure you want to cancel this booking? Your
                    cancellation request will be sent to the server and the
                    refund will be handled through Razorpay.
                  </p>
                </div>

                <div className="mt-5 rounded-2xl border border-gray-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="text-xs text-gray-500">
                      Booking reference
                    </span>
                    <span className="break-all font-mono text-sm font-semibold text-gray-900">
                      {booking.bookingReference}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 border-t-2 border-dashed border-gray-200 pt-3">
                    <span className="text-xs text-gray-500">
                      Total amount
                    </span>
                    <span className="text-xl font-extrabold text-[#0B1F3A]">
                      ₹{booking.totalAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="cancellationReason"
                    className="mb-2 block text-sm font-semibold text-gray-800"
                  >
                    Reason for cancellation
                    <span className="ml-1 text-red-600">*</span>
                  </label>

                  <textarea
                    id="cancellationReason"
                    value={cancellationReason}
                    onChange={(event) =>
                      setCancellationReason(event.target.value)
                    }
                    placeholder="Please explain why you want to cancel this booking..."
                    rows={4}
                    maxLength={500}
                    disabled={isCancelling}
                    className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 disabled:cursor-not-allowed disabled:bg-gray-100"
                  />

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-gray-500">
                      Minimum 5 characters required.
                    </p>

                    <span className="text-xs text-gray-500">
                      {cancellationReason.length}/500
                    </span>
                  </div>

                  {trimmedCancellationReason.length > 0 &&
                    trimmedCancellationReason.length < 5 && (
                      <p className="mt-2 text-xs font-medium text-red-600">
                        Please enter at least 5 characters.
                      </p>
                    )}
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={() => {
                      setCancelConfirmationBookingId(null);
                      setCancellationReason("");
                    }}
                    className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    Go Back
                  </button>

                  <button
                    type="button"
                    disabled={isCancelling || !isCancellationReasonValid}
                    onClick={handleCancelBooking}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCancelling ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Cancelling...
                      </>
                    ) : (
                      <>
                        <Ban size={17} />
                        Yes, Cancel
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PassengerBookingDetails;

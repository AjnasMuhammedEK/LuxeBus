
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BusFront,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Ticket,
  XCircle,
  LoaderCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import {
  getPassengerBookingById,
  getPassengerTripById,
} from "../services/passengerTripService";

import { generatePassengerTicketPdf } from "@/utils/generatePassengerTicketPdf"; 

import type {
  IPassengerBooking,
  IPassengerTrip,
} from "@/types/passengerTrip.types";

const PassengerTicket = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<IPassengerBooking | null>(null);
  const [trip, setTrip] = useState<IPassengerTrip | null>(null);

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const fetchTicket = async () => {
      if (!bookingId) {
        setError("Invalid booking ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const bookingResponse =
          await getPassengerBookingById(bookingId);

        if (
          bookingResponse.bookingStatus !== "CONFIRMED" ||
          bookingResponse.paymentStatus !== "SUCCESS"
        ) {
          throw new Error("This booking is not confirmed.");
        }

        if (
          !bookingResponse.ticketQrToken ||
          !["VALID", "BOARDED"].includes(
            bookingResponse.ticketStatus,
          )
        ) {
          throw new Error("Your ticket QR code is not available.");
        }

        const tripResponse = await getPassengerTripById(
          bookingResponse.tripId,
        );

        setBooking(bookingResponse);
        setTrip(tripResponse);
        setError("");
      } catch (error: unknown) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load your ticket.",
        );
      } finally {
        setLoading(false);
      }
    };

    void fetchTicket();
  }, [bookingId]);

  const handleDownload = async () => {
    if (!booking || !trip) {
      return;
    }

    try {
      setDownloading(true);
      setDownloadError("");

      await generatePassengerTicketPdf(booking, trip);
    } catch (error: unknown) {
      console.error("Ticket PDF generation failed:", error);

      setDownloadError(
        error instanceof Error
          ? error.message
          : "Unable to download your ticket. Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleBack = () => {
    navigate("/trips");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-700 border-t-transparent" />

          <p className="mt-4 text-sm font-medium text-gray-600">
            Preparing your ticket...
          </p>
        </div>
      </main>
    );
  }

  if (error || !booking || !trip) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <XCircle size={46} className="mx-auto text-red-500" />

          <h1 className="mt-4 text-xl font-bold text-gray-900">
            Ticket unavailable
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {error || "We couldn't find this booking."}
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft size={17} />
            Back to Trips
          </button>
        </div>
      </main>
    );
  }

  const departureDate = new Date(
    trip.departureAt,
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const busName = [
    trip.busSnapshot.manufacturer,
    trip.busSnapshot.model,
  ]
    .filter(Boolean)
    .join(" ");

  const qrValue = `LUXEBUS:TICKET:${booking.ticketQrToken}`;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <ArrowLeft size={17} />
            Back to Trips
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Download size={17} />
            )}

            {downloading ? "Generating PDF..." : "Download Ticket"}
          </button>
        </div>

        {downloadError && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {downloadError}
          </div>
        )}

        <div
          id="passenger-ticket"
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg"
        >
          <div className="bg-[#0B1F3A] px-6 py-7 text-white sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <BusFront size={25} className="text-[#C9A227]" />

                  <span className="text-2xl font-extrabold tracking-wide">
                    LuxeBus
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-300">
                  Your journey, our priority.
                </p>
              </div>

              <div className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-4 py-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 size={17} />
                  Booking Confirmed
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-white/15 pt-5">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
                Booking reference
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold tracking-wider sm:text-3xl">
                  {booking.bookingReference}
                </h1>

                <span className="rounded-md bg-[#C9A227] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
                  E-Ticket
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  From
                </p>

                <h2 className="mt-2 text-xl font-bold text-gray-900">
                  {trip.routeSnapshot.origin.name}
                </h2>
              </div>

              <div className="hidden text-[#C9A227] sm:block">
                <div className="flex items-center gap-2">
                  <div className="h-px w-8 bg-gray-300" />

                  <BusFront size={22} />

                  <div className="h-px w-8 bg-gray-300" />
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  To
                </p>

                <h2 className="mt-2 text-xl font-bold text-gray-900">
                  {trip.routeSnapshot.destination.name}
                </h2>
              </div>
            </div>

            <div className="my-7 border-t border-dashed border-gray-300" />

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-[#0B1F3A]">
                  <CalendarDays size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">
                    Departure date
                  </p>

                  <p className="mt-1 text-sm font-bold text-gray-900">
                    {departureDate}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-[#0B1F3A]">
                  <Clock size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">
                    Departure time
                  </p>

                  <p className="mt-1 text-sm font-bold text-gray-900">
                    {trip.departureTime}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-[#0B1F3A]">
                  <BusFront size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">Bus</p>

                  <p className="mt-1 text-sm font-bold text-gray-900">
                    {busName || "Bus details unavailable"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {trip.busSnapshot.registrationNumber || "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-[#0B1F3A]">
                  <Building2 size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">
                    Travel operator
                  </p>

                  <p className="mt-1 text-sm font-bold text-gray-900">
                    {booking.operatorId.legalEntityName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-[#0B1F3A]">
                  <Ticket size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">Total seats</p>

                  <p className="mt-1 text-sm font-bold text-gray-900">
                    {booking.seats.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="my-7 border-t border-gray-200" />

            <div>
              <h3 className="text-base font-bold text-gray-900">
                Your seat details
              </h3>

              <div className="mt-4 flex flex-wrap gap-3">
                {booking.seats.map((seat) => (
                  <div
                    key={seat.seatId}
                    className="min-w-20 rounded-lg border border-[#C9A227]/50 bg-amber-50 px-4 py-3 text-center"
                  >
                    <p className="text-xs text-gray-500">Seat</p>

                    <p className="mt-1 text-lg font-extrabold text-[#0B1F3A]">
                      {seat.seatNumber}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      ₹{seat.fare}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="my-7 border-t border-gray-200" />

            <div className="flex flex-col items-center justify-between gap-6 rounded-xl bg-slate-50 p-5 sm:flex-row">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Total paid
                </p>

                <p className="mt-2 text-3xl font-extrabold text-[#0B1F3A]">
                  ₹{booking.totalAmount.toLocaleString("en-IN")}
                </p>

                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Payment successful
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-3 text-center">
                <QRCodeSVG
                  value={qrValue}
                  size={132}
                  level="H"
                  includeMargin
                />

                <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  Ticket QR
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#0B1F3A] px-6 py-5 text-center text-xs leading-6 text-slate-300 sm:px-8">
            <p className="font-semibold text-white">
              Thank you for choosing LuxeBus!
            </p>

            <p>
              Please keep this ticket ready when boarding the bus.
            </p>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-gray-400">
          Keep your e-ticket accessible throughout your journey.
        </p>
      </div>
    </main>
  );
};

export default PassengerTicket;

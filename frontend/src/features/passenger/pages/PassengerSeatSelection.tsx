import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BusFront,
  CheckCircle2,
  LoaderCircle,
  XCircle,
  CreditCard,
  MapPin,
} from "lucide-react";
import toast from "react-hot-toast";

import PassengerSeatLayout from "../components/PassengerSeatLayout";

import {
  getPassengerTripById,
  lockPassengerSeats,
  releasePassengerSeats,
  createPassengerBooking,
  createPassengerPaymentOrder,
  verifyPassengerPayment,
} from "../services/passengerTripService";

import { connectSocket, socket } from "@/socket/socket";
import { loadRazorpay } from "@/utils/loadRazorpay";

import type {
  IPassengerTrip,
  IPassengerTripSeat,
  IPassengerBooking,
} from "@/types/passengerTrip.types";

const MAX_SELECTABLE_SEATS = 6;

interface SeatSocketPayload {
  tripId: string;
  seatIds: string[];
  expiresIn?: number;
}

interface BookingPointOption {
  name: string;
  address: string;
  placeId: string;
  order: number;
}

const PassengerSeatSelection = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [trip, setTrip] = useState<IPassengerTrip | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [pendingSeatIds, setPendingSeatIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedBoardingPoint, setSelectedBoardingPoint] =
    useState("");

  const [selectedDroppingPoint, setSelectedDroppingPoint] =
    useState("");

  const [creatingBooking, setCreatingBooking] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [booking, setBooking] = useState<IPassengerBooking | null>(null);

  const fetchTrip = useCallback(
    async (showLoader = false) => {
      if (!tripId) {
        setError("Invalid trip ID.");
        setLoading(false);
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        const response = await getPassengerTripById(tripId);

        setTrip(response);

        setSelectedSeats((previous) =>
          previous.filter((seatId) =>
            response.seats.some(
              (seat) =>
                seat.seatId === seatId && seat.status === "LOCKED",
            ),
          ),
        );

        setError("");
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load trip details.";

        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [tripId],
  );

  // Initial trip fetch only. No polling.
  // Defer the initial request so state updates are not triggered
  // synchronously during the effect execution.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchTrip();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [fetchTrip]);

  // Socket.IO real-time seat updates.
  useEffect(() => {
    if (!tripId) return;

    connectSocket();

    const joinTripRoom = () => {
      socket.emit("trip:join", tripId);
      void fetchTrip();
    };

    const handleSeatLocked = (payload: SeatSocketPayload) => {
      if (payload.tripId !== tripId) return;

      setTrip((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          seats: previous.seats.map((seat) =>
            payload.seatIds.includes(seat.seatId)
              ? { ...seat, status: "LOCKED" }
              : seat,
          ),
        };
      });
    };

    const handleSeatUnlocked = (payload: SeatSocketPayload) => {
      if (payload.tripId !== tripId) return;

      setTrip((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          seats: previous.seats.map((seat) =>
            payload.seatIds.includes(seat.seatId)
              ? { ...seat, status: "AVAILABLE" }
              : seat,
          ),
        };
      });
    };

    const handleSeatBooked = (payload: SeatSocketPayload) => {
      if (payload.tripId !== tripId) return;

      setTrip((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          seats: previous.seats.map((seat) =>
            payload.seatIds.includes(seat.seatId)
              ? { ...seat, status: "BOOKED" }
              : seat,
          ),
        };
      });

      setSelectedSeats((previous) =>
        previous.filter(
          (seatId) => !payload.seatIds.includes(seatId),
        ),
      );
    };

    socket.on("connect", joinTripRoom);
    socket.on("seat:locked", handleSeatLocked);
    socket.on("seat:unlocked", handleSeatUnlocked);
    socket.on("seat:booked", handleSeatBooked);

    if (socket.connected) {
      joinTripRoom();
    }

    return () => {
      socket.off("connect", joinTripRoom);
      socket.off("seat:locked", handleSeatLocked);
      socket.off("seat:unlocked", handleSeatUnlocked);
      socket.off("seat:booked", handleSeatBooked);

      if (socket.connected) {
        socket.emit("trip:leave", tripId);
      }
    };
  }, [tripId, fetchTrip]);

  const handleBack = () => {
    const previousPage = location.state?.from;

    if (typeof previousPage === "string") {
      navigate(previousPage);
      return;
    }

    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }

    navigate("/trips");
  };

  const handleSeatSelect = async (seat: IPassengerTripSeat) => {
    if (booking || creatingBooking || processingPayment) {
      return;
    }

    if (!tripId || pendingSeatIds.includes(seat.seatId)) {
      return;
    }

    const isAlreadySelected = selectedSeats.includes(seat.seatId);

    if (isAlreadySelected) {
      try {
        setPendingSeatIds((previous) => [...previous, seat.seatId]);

        await releasePassengerSeats(tripId, [seat.seatId]);

        setSelectedSeats((previous) =>
          previous.filter((id) => id !== seat.seatId),
        );

        await fetchTrip();
      } catch (error: unknown) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to release this seat",
        );
      } finally {
        setPendingSeatIds((previous) =>
          previous.filter((id) => id !== seat.seatId),
        );
      }

      return;
    }

    if (seat.status !== "AVAILABLE") {
      toast.error("This seat is no longer available");
      return;
    }

    if (selectedSeats.length >= MAX_SELECTABLE_SEATS) {
      toast.error("You can select a maximum of 6 seats");
      return;
    }

    try {
      setPendingSeatIds((previous) => [...previous, seat.seatId]);

      const response = await lockPassengerSeats(tripId, [
        seat.seatId,
      ]);

      if (!response.success) {
        throw new Error(response.message || "Unable to lock this seat");
      }

      setSelectedSeats((previous) =>
        previous.includes(seat.seatId)
          ? previous
          : [...previous, seat.seatId],
      );

      await fetchTrip();
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "This seat could not be locked",
      );

      await fetchTrip();
    } finally {
      setPendingSeatIds((previous) =>
        previous.filter((id) => id !== seat.seatId),
      );
    }
  };

  const openRazorpayCheckout = async (
    paymentBooking: IPassengerBooking,
  ) => {
    if (
      !paymentBooking._id ||
      paymentBooking.bookingStatus !== "PENDING_PAYMENT" ||
      paymentBooking.paymentStatus !== "PENDING"
    ) {
      toast.error("This booking is not available for payment.");
      return;
    }

    try {
      setProcessingPayment(true);

      const loaded = await loadRazorpay();

      if (!loaded) {
        throw new Error("Unable to load Razorpay payment gateway");
      }

      const order = await createPassengerPaymentOrder(
        paymentBooking._id,
      );

      const options: RazorpayOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "LuxeBus",
        description: `Bus booking - ${paymentBooking.bookingReference}`,
        order_id: order.orderId,
        theme: {
          color: "#0B1F3A",
        },
        handler: async (paymentResponse) => {
          try {
            const confirmedBooking = await verifyPassengerPayment({
              bookingId: paymentBooking._id,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            });

            if (
              confirmedBooking.bookingStatus !== "CONFIRMED" ||
              confirmedBooking.paymentStatus !== "SUCCESS"
            ) {
              throw new Error(
                "Booking confirmation could not be verified.",
              );
            }

            setBooking(confirmedBooking);
            setSelectedSeats([]);

            toast.success("Payment successful! Booking confirmed.");

            navigate(`/ticket/${confirmedBooking._id}`, {
              replace: true,
            });
          } catch (error: unknown) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Payment verification failed",
            );

            await fetchTrip();
          } finally {
            setProcessingPayment(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingPayment(false);

            toast(
              "Payment window closed. Your booking is still awaiting payment.",
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        setProcessingPayment(false);

        toast.error(
          response.error.description || "Payment attempt failed",
        );
      });

      razorpay.open();
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to initiate payment",
      );

      setProcessingPayment(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (
      !tripId ||
      !trip ||
      selectedSeats.length === 0 ||
      !selectedBoardingPoint ||
      !selectedDroppingPoint ||
      pendingSeatIds.length > 0 ||
      creatingBooking ||
      processingPayment ||
      booking
    ) {
      return;
    }

    const route = trip.routeSnapshot;

    const boardingPoint =
      selectedBoardingPoint === route.origin.placeId
        ? route.origin
        : route.stops.find(
            (stop) =>
              stop.placeId === selectedBoardingPoint &&
              stop.isBoardingPoint,
          );

    const droppingPoint =
      selectedDroppingPoint === route.destination.placeId
        ? route.destination
        : route.stops.find(
            (stop) =>
              stop.placeId === selectedDroppingPoint &&
              stop.isDroppingPoint,
          );

    if (!boardingPoint || !droppingPoint) {
      toast.error("Please select valid boarding and dropping points");
      return;
    }

    const boardingOrder =
      boardingPoint === route.origin
        ? 0
        : route.stops.find(
            (stop) => stop.placeId === boardingPoint.placeId,
          )?.order;

    const droppingOrder =
      droppingPoint === route.destination
        ? route.stops.length + 1
        : route.stops.find(
            (stop) => stop.placeId === droppingPoint.placeId,
          )?.order;

    if (
      boardingOrder === undefined ||
      droppingOrder === undefined ||
      boardingOrder >= droppingOrder
    ) {
      toast.error("Dropping point must be after boarding point");
      return;
    }

    try {
      setCreatingBooking(true);

      const createdBooking = await createPassengerBooking(
        tripId,
        selectedSeats,
        boardingPoint.placeId,
        droppingPoint.placeId,
      );

      setBooking(createdBooking);

      toast.success("Proceeding to secure payment...");

      await openRazorpayCheckout(createdBooking);
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create booking",
      );

      await fetchTrip();
    } finally {
      setCreatingBooking(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!booking || processingPayment) return;

    await openRazorpayCheckout(booking);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center">
          <LoaderCircle
            size={38}
            className="animate-spin text-emerald-700"
          />
          <p className="mt-4 text-sm font-medium text-gray-600">
            Loading seat layout...
          </p>
        </div>
      </main>
    );
  }

  if (error || !trip) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <XCircle size={42} className="mx-auto text-red-500" />

          <h2 className="mt-4 text-xl font-bold text-gray-900">
            Unable to load trip
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error || "Trip details not found."}
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <ArrowLeft size={16} />
            Back to Trips
          </button>
        </div>
      </main>
    );
  }

  const layout = trip.busSnapshot?.seatLayoutSnapshot;

  if (!layout) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <XCircle size={42} className="mx-auto text-red-500" />

          <h2 className="mt-4 text-xl font-bold text-gray-900">
            Seat layout unavailable
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            The bus seat layout was not found in this trip. Please
            refresh and try again.
          </p>

          <button
            type="button"
            onClick={() => void fetchTrip(true)}
            className="mt-6 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  const route = trip.routeSnapshot;

  const boardingOptions: BookingPointOption[] = [
    {
      name: route.origin.name,
      address: route.origin.address,
      placeId: route.origin.placeId,
      order: 0,
    },
    ...route.stops
      .filter((stop) => stop.isBoardingPoint)
      .map((stop) => ({
        name: stop.name,
        address: stop.address,
        placeId: stop.placeId,
        order: stop.order,
      })),
  ].sort((a, b) => a.order - b.order);

  const droppingOptions: BookingPointOption[] = [
    ...route.stops
      .filter((stop) => stop.isDroppingPoint)
      .map((stop) => ({
        name: stop.name,
        address: stop.address,
        placeId: stop.placeId,
        order: stop.order,
      })),
    {
      name: route.destination.name,
      address: route.destination.address,
      placeId: route.destination.placeId,
      order: route.stops.length + 1,
    },
  ].sort((a, b) => a.order - b.order);

  const selectedBoardingDetails = boardingOptions.find(
    (point) => point.placeId === selectedBoardingPoint,
  );

  const selectedDroppingDetails = droppingOptions.find(
    (point) => point.placeId === selectedDroppingPoint,
  );

  const availableDroppingOptions = selectedBoardingDetails
    ? droppingOptions.filter(
        (point) => point.order > selectedBoardingDetails.order,
      )
    : [];

  const availableBoardingOptions = selectedDroppingDetails
    ? boardingOptions.filter(
        (point) => point.order < selectedDroppingDetails.order,
      )
    : boardingOptions;

  const availableSeats = trip.seats.filter(
    (seat) => seat.status === "AVAILABLE",
  ).length;

  const selectedSeatDetails = trip.seats.filter((seat) =>
    selectedSeats.includes(seat.seatId),
  );

  const totalPrice = selectedSeats.length * trip.ticketPrice;

  const departureDate = new Date(trip.departureAt).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  );

  const isBookingConfirmed =
    booking?.bookingStatus === "CONFIRMED" &&
    booking.paymentStatus === "SUCCESS";

  const isBookingPending =
    booking?.bookingStatus === "PENDING_PAYMENT" &&
    booking.paymentStatus === "PENDING";

  const canContinue =
    selectedSeats.length > 0 &&
    pendingSeatIds.length === 0 &&
    !!selectedBoardingDetails &&
    !!selectedDroppingDetails &&
    selectedBoardingDetails.order < selectedDroppingDetails.order;

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={handleBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-emerald-700"
        >
          <ArrowLeft size={18} />
          Back to Trips
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Select Your Seats
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Choose your preferred seats and select your boarding and
            dropping points.
          </p>
        </div>

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <BusFront size={18} />
                {trip.busSnapshot?.manufacturer} {trip.busSnapshot?.model}
              </div>

              <h2 className="mt-2 text-lg font-bold text-gray-900">
                {route.origin.name}
                <span className="mx-2 text-gray-400">→</span>
                {route.destination.name}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {departureDate} • {trip.departureTime}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                {trip.busSnapshot?.registrationNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:min-w-[240px]">
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">
                  Available seats
                </p>
                <p className="mt-1 text-xl font-bold text-emerald-800">
                  {availableSeats}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-xs text-blue-700">Price per seat</p>
                <p className="mt-1 text-xl font-bold text-blue-800">
                  ₹{trip.ticketPrice}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-6">
                <h2 className="text-lg font-bold text-gray-900">
                  Bus Seat Layout
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {layout.name} • {layout.totalCapacity} seats
                </p>
              </div>

              <PassengerSeatLayout
                layout={layout}
                seats={trip.seats}
                selectedSeats={selectedSeats}
                pendingSeatIds={pendingSeatIds}
                onSeatSelect={handleSeatSelect}
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5">
                <div className="flex items-center gap-2">
                  <MapPin size={20} className="text-emerald-700" />

                  <h2 className="text-lg font-bold text-gray-900">
                    Boarding & Dropping Points
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Select where you want to board the bus and where you
                  want to get down.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="boardingPoint"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Boarding Point
                  </label>

                  <select
                    id="boardingPoint"
                    value={selectedBoardingPoint}
                    disabled={
                      !!booking ||
                      creatingBooking ||
                      processingPayment
                    }
                    onChange={(event) => {
                      const nextBoardingPoint = event.target.value;

                      setSelectedBoardingPoint(nextBoardingPoint);

                      const nextBoarding = boardingOptions.find(
                        (point) =>
                          point.placeId === nextBoardingPoint,
                      );

                      const currentDropping = droppingOptions.find(
                        (point) =>
                          point.placeId === selectedDroppingPoint,
                      );

                      if (
                        currentDropping &&
                        nextBoarding &&
                        currentDropping.order <= nextBoarding.order
                      ) {
                        setSelectedDroppingPoint("");
                      }
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
                  >
                    <option value="">Select boarding point</option>

                    {availableBoardingOptions.map((point) => (
                      <option
                        key={`${point.placeId}-${point.order}`}
                        value={point.placeId}
                      >
                        {point.name}
                      </option>
                    ))}
                  </select>

                  {selectedBoardingDetails && (
                    <p className="mt-2 text-xs text-gray-500">
                      {selectedBoardingDetails.address}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-gray-400">
                    Available boarding locations only.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="droppingPoint"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Dropping Point
                  </label>

                  <select
                    id="droppingPoint"
                    value={selectedDroppingPoint}
                    disabled={
                      !selectedBoardingPoint ||
                      !!booking ||
                      creatingBooking ||
                      processingPayment
                    }
                    onChange={(event) =>
                      setSelectedDroppingPoint(event.target.value)
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
                  >
                    <option value="">Select dropping point</option>

                    {availableDroppingOptions.map((point) => (
                      <option
                        key={`${point.placeId}-${point.order}`}
                        value={point.placeId}
                      >
                        {point.name}
                      </option>
                    ))}
                  </select>

                  {selectedDroppingDetails && (
                    <p className="mt-2 text-xs text-gray-500">
                      {selectedDroppingDetails.address}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-gray-400">
                    Choose a location after your boarding point.
                  </p>
                </div>
              </div>

              {selectedBoardingDetails && selectedDroppingDetails && (
                <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Your selected route
                  </p>

                  <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:gap-3">
                    <span className="font-semibold text-gray-900">
                      {selectedBoardingDetails.name}
                    </span>

                    <span className="text-emerald-700">→</span>

                    <span className="font-semibold text-gray-900">
                      {selectedDroppingDetails.name}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900">
              Booking Summary
            </h2>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Selected seats</span>

                <span className="font-semibold text-gray-900">
                  {booking?.seats.length ?? selectedSeats.length}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 text-sm">
                <span className="text-gray-500">Seat numbers</span>

                <span className="text-right font-semibold text-gray-900">
                  {booking
                    ? booking.seats
                        .map((seat) => seat.seatNumber)
                        .join(", ")
                    : selectedSeatDetails.length > 0
                      ? selectedSeatDetails
                          .map((seat) => seat.seatNumber)
                          .join(", ")
                      : "None"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 text-sm">
                <span className="text-gray-500">Boarding</span>

                <span className="text-right font-semibold text-gray-900">
                  {booking?.boardingPoint?.name ||
                    selectedBoardingDetails?.name ||
                    "Not selected"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 text-sm">
                <span className="text-gray-500">Dropping</span>

                <span className="text-right font-semibold text-gray-900">
                  {booking?.droppingPoint?.name ||
                    selectedDroppingDetails?.name ||
                    "Not selected"}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Price per seat</span>

                <span className="font-semibold text-gray-900">
                  ₹{trip.ticketPrice}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-700">
                    Total amount
                  </span>

                  <span className="text-xl font-bold text-emerald-700">
                    ₹{booking?.totalAmount ?? totalPrice}
                  </span>
                </div>
              </div>
            </div>

            {booking && (
              <div
                className={`mt-5 rounded-lg border p-4 ${
                  isBookingConfirmed
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-amber-200 bg-amber-50"
                }`}
              >
                <div
                  className={`flex items-center gap-2 ${
                    isBookingConfirmed
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {isBookingConfirmed ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <CreditCard size={18} />
                  )}

                  <p className="font-semibold">
                    {isBookingConfirmed
                      ? "Booking confirmed!"
                      : "Payment pending"}
                  </p>
                </div>

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-600">
                      Booking reference
                    </span>

                    <span className="font-bold text-gray-900">
                      {booking.bookingReference}
                    </span>
                  </div>

                  <div className="flex justify-between gap-2">
                    <span className="text-gray-600">
                      Booking status
                    </span>

                    <span className="font-semibold text-gray-900">
                      {booking.bookingStatus}
                    </span>
                  </div>

                  <div className="flex justify-between gap-2">
                    <span className="text-gray-600">
                      Payment status
                    </span>

                    <span className="font-semibold text-gray-900">
                      {booking.paymentStatus}
                    </span>
                  </div>
                </div>

                {isBookingConfirmed && (
                  <p className="mt-3 text-xs leading-5 text-emerald-700">
                    Your payment has been verified and your seats are
                    confirmed.
                  </p>
                )}

                {isBookingPending && (
                  <>
                    <p className="mt-3 text-xs leading-5 text-amber-700">
                      Your booking is waiting for payment. Complete
                      payment before the temporary reservation expires.
                    </p>

                    <button
                      type="button"
                      onClick={handleRetryPayment}
                      disabled={processingPayment}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      {processingPayment ? (
                        <>
                          <LoaderCircle
                            size={18}
                            className="animate-spin"
                          />
                          Opening Payment...
                        </>
                      ) : (
                        <>
                          <CreditCard size={18} />
                          Pay Now ₹{booking.totalAmount}
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            )}

            {!booking && (
              <>
                {selectedSeats.length > 0 && (
                  <div className="mt-5 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                    <CheckCircle2 size={16} className="shrink-0" />
                    {selectedSeats.length} seat(s) locked successfully.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  disabled={
                    !canContinue ||
                    creatingBooking ||
                    processingPayment
                  }
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {creatingBooking || processingPayment ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Preparing Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard size={18} />
                      Continue to Payment
                    </>
                  )}
                </button>

                {!canContinue && selectedSeats.length > 0 && (
                  <p className="mt-3 text-center text-xs text-gray-400">
                    Select your boarding and dropping points to
                    continue.
                  </p>
                )}
              </>
            )}

            <p className="mt-5 text-xs leading-5 text-gray-400">
              Selected seats are temporarily locked for 5 minutes.
              Complete payment before the reservation expires.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
};

export default PassengerSeatSelection;
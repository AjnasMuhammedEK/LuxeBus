import { Router } from "express";

import { container } from "../DI/container";
import { TYPES } from "../DI/types";

import { authMiddleware } from "../middleware/authMiddleware";

import { UserController } from "../controller/userController/implementation/UserController";
import { PassengerTripController } from "../controller/passengerTrip/implementation/PassengerTripController";
import { SeatLockController } from "../controller/userController/seatLock/implementation/SeatLockController";
import { BookingController } from "../controller/userController/booking/implementation/BookingController";
import { PaymentController } from "../controller/userController/payment/implementation/PaymentController";
import { BroadcastController } from "../controller/operator/broadcast/implementation/BroadcastController";

const router = Router();

const userController = container.get<UserController>(TYPES.UserController);

const passengerTripController =
  container.get<PassengerTripController>(TYPES.PassengerTripController);

const seatLockController = container.get<SeatLockController>(
  TYPES.SeatLockController,
);

const bookingController = container.get<BookingController>(
  TYPES.BookingController,
);

const broadcastController = container.get<BroadcastController>(
  TYPES.BroadcastController,
);

const paymentController = container.get<PaymentController>(
  TYPES.PaymentController,
);

router.get("/trips/search", passengerTripController.searchTrips);
router.get("/trips", passengerTripController.getUpcomingTrips);
router.get(
  "/trips/:tripId",
  authMiddleware,
  passengerTripController.getTripById,
);

router.get("/profile", authMiddleware, userController.getProfile);
router.patch("/profile", authMiddleware, userController.updateProfile);
router.patch("/changePassword", authMiddleware, userController.changePassword);

router.post(
  "/trips/:tripId/seat-locks",
  authMiddleware,
  seatLockController.lockSeats,
);

router.delete(
  "/trips/:tripId/seat-locks",
  authMiddleware,
  seatLockController.releaseSeats,
);

router.post(
  "/trips/:tripId/bookings",
  authMiddleware,
  bookingController.createBooking,
);

router.get(
  "/bookings",
  authMiddleware,
  bookingController.getBookings,
);

router.post(
  "/payments/create-order/:bookingId",
  authMiddleware,
  paymentController.createPaymentOrder,
);

router.post(
  "/payments/verify",
  authMiddleware,
  paymentController.verifyPayment,
);

router.get(
  "/bookings/:bookingId",
  authMiddleware,
  bookingController.getBookingById,
);
router.post(
  "/trips/:tripId/bookings",
  authMiddleware,
  bookingController.createBooking,
);

router.get(
  "/bookings",
  authMiddleware,
  bookingController.getBookings,
);

router.get(
  "/bookings/:bookingId",
  authMiddleware,
  bookingController.getBookingById,
);

router.patch(
  "/bookings/:bookingId/cancel",
  authMiddleware,
  bookingController.cancelBooking,
);
 
 router.get(
  "/broadcast/my-messages",
  authMiddleware,
  broadcastController.getPassengerBroadcastMessages,
);


router.get(
  "/broadcast/trips/:tripId/messages",
  authMiddleware,
  broadcastController.getPassengerTripBroadcastMessages
);

export default router;
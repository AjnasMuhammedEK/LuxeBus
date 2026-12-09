
import { Router } from "express";

import { container } from "../DI/container";
import { TYPES } from "../DI/types";

import { authMiddleware } from "../middleware/authMiddleware";

import { StaffTripController } from "../controller/staff/implementation/StaffTripController";

const router = Router();

const staffTripController = container.get<StaffTripController>(
  TYPES.StaffTripController,
);

router.use(authMiddleware);

router.get(
  "/trips",
  staffTripController.getAssignedTrips,
);

router.get(
  "/trips/:tripId",
  staffTripController.getTripById,
);

router.get(
  "/trips/:tripId/bookings",
  staffTripController.getTripBookings,
);

router.get(
  "/trips/:tripId/bookings/:bookingId",
  staffTripController.getBookingDetails,
);

router.post(
  "/trips/:tripId/verify-passenger",
  staffTripController.verifyPassenger,
);

router.patch(
  "/trips/:tripId/bookings/:bookingId/boarding",
  staffTripController.updateBoardingStatus,
);

router.patch(
  "/trips/:tripId/status",
  staffTripController.updateTripStatus,
);

router.patch(
  "/trips/:tripId/complete",
  staffTripController.completeJourney,
);

router.post(
  "/trips/:tripId/scan-qr",
  staffTripController.scanQrToken,
);

export default router;


import { Routes, Route, Navigate } from "react-router-dom";

import OperatorLayout from "@/components/layouts/operator/OperatorLayout";

import OperatorRegisterSection from "@/features/auth/operator/pages/OperatorRegister";
import OperatorLoginSection from "@/features/auth/operator/pages/OperatorLogin";

import OperatorStatusSection from "@/features/operator/home/OperatorStatusSection";
import Home from "@/features/operator/home/Home";

import ProtectedRoute from "@/routes/ProtectedRoute";
import PublicRoute from "./PublicRoute";

import StaffManagement from "@/features/operator/staffs/pages/StaffManagement";
import FleetManagement from "@/features/operator/fleet/pages/FleetManagement";
import RouteManagement from "@/features/operator/routes/pages/RouteManagement";

import TripScheduleManagement from "@/features/operator/tripSchedules/pages/TripScheduleManagement";
import TripManagement from "@/features/operator/trips/pages/TripManagement";
import OperatorBookingManagement from "@/features/operator/booking/pages/OperatorBookingManagement";

import BroadcastMessaging from "@/features/operator/broadcast/pages/BroadcastMessaging";

const OperatorRoutes = () => {
  return (
    <Routes>
      <Route index element={<Navigate to="login" replace />} />

      <Route element={<PublicRoute role="operator" />}>
        <Route path="register" element={<OperatorRegisterSection />} />
        <Route path="login" element={<OperatorLoginSection />} />
      </Route>

      <Route path="status" element={<OperatorStatusSection />} />

      <Route element={<ProtectedRoute role="operator" />}>
        <Route element={<OperatorLayout />}>
          <Route path="home" element={<Home />} />

          <Route path="staff" element={<StaffManagement />} />

          <Route path="fleet" element={<FleetManagement />} />

          <Route path="routes" element={<RouteManagement />} />

          <Route
            path="scheduleTrip"
            element={<TripScheduleManagement />}
          />

          <Route path="trips" element={<TripManagement />} />

          <Route
            path="bookings"
            element={<OperatorBookingManagement />}
          />

          <Route
            path="broadcast"
            element={<BroadcastMessaging />}
          />
        </Route>
      </Route>
    </Routes>
  );
};

export default OperatorRoutes;

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/redux/store/store";

interface ProtectedRouteProps {
  role: "user" | "operator" | "admin" | "staff";
}

const ProtectedRoute = ({ role }: ProtectedRouteProps) => {
  const location = useLocation();

  const user = useSelector((state: RootState) => state.auth.user);
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated
  );

  const operator = useSelector((state: RootState) => state.operatorAuth.operator);
  const admin = useSelector((state: RootState) => state.adminAuth.admin);
  const staff = useSelector((state: RootState) => state.staffAuth.staff);

  if (role === "user") {
    return user && isAuthenticated ? (
      <Outlet />
    ) : (
      <Navigate to="/login" replace state={{ from: location }} />
    );
  }

  if (role === "operator") {
    if (!operator) {
      return <Navigate to="/operator/login" replace />;
    }

    if (operator.status !== "approved") {
      return <Navigate to="/operator/status" replace />;
    }

    return <Outlet />;
  }

  if (role === "admin") {
    return admin ? <Outlet /> : <Navigate to="/admin/login" replace />;
  }

  if (role === "staff") {
    return staff ? <Outlet /> : <Navigate to="/staff/login" replace />;
  }

  return <Navigate to="/" replace />;
};

export default ProtectedRoute;
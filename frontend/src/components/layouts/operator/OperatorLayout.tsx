
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import OperatorSidebar from "./OperatorSidebar";
import OperatorNavbar from "./OperatorNavbar";

function OperatorLayout() {
  const location = useLocation();

  const [sidebarState, setSidebarState] = useState({
    pathname: location.pathname,
    isOpen: false,
  });

  
 
  const isSidebarOpen =
    sidebarState.pathname === location.pathname && sidebarState.isOpen;

  const handleOpenSidebar = () => {
    setSidebarState({
      pathname: location.pathname,
      isOpen: true,
    });
  };

  const handleCloseSidebar = () => {
    setSidebarState({
      pathname: location.pathname,
      isOpen: false,
    });
  };

 
useEffect(() => {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      setSidebarState({
        pathname: location.pathname,
        isOpen: false,
      });
    }
  };

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden">
      <OperatorSidebar
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <OperatorNavbar onMenuClick={handleOpenSidebar} />

        <main className="min-h-screen bg-gray-50 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default OperatorLayout;

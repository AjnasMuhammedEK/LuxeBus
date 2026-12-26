
import { NavLink } from "react-router-dom";
import {
  Home,
  Route,
  CalendarCheck,
  Bus,
  CalendarClock,
  Users,
  BarChart3,
  Headset,
  Radio,
  UserCircle,
  X,
} from "lucide-react";

import logo from "../../../../public/logo.png";

interface SidebarLinkItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface OperatorSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const sidebarLinks: SidebarLinkItem[] = [
  {
    label: "Home",
    href: "/operator/home",
    icon: Home,
  },
  {
    label: "Route Management",
    href: "/operator/routes",
    icon: Route,
  },
  {
    label: "Booking Management",
    href: "/operator/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Fleet Management",
    href: "/operator/fleet",
    icon: Bus,
  },
  {
    label: "Trip Schedules",
    href: "/operator/scheduleTrip",
    icon: CalendarClock,
  },
  {
    label: "Trip Management",
    href: "/operator/trips",
    icon: Bus,
  },
  {
    label: "Staff Management",
    href: "/operator/staff",
    icon: Users,
  },
  {
    label: "Reports",
    href: "/operator/reports",
    icon: BarChart3,
  },
  {
    label: "Support",
    href: "/operator/support",
    icon: Headset,
  },
  {
    label: "Broadcast Messaging",
    href: "/operator/broadcast",
    icon: Radio,
  },
  {
    label: "Profile",
    href: "/operator/profile",
    icon: UserCircle,
  },
];

const OperatorSidebar = ({
  isOpen = false,
  onClose,
}: OperatorSidebarProps) => {
  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 lg:hidden ${
          isOpen
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col bg-[#0b1437] text-gray-300 transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-6 py-5">
          <img
            src={logo}
            alt="LuxeBus Logo"
            className="h-10 w-auto object-contain"
          />

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-300 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {sidebarLinks.map((link) => (
            <NavLink
              key={link.label}
              to={link.href}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "border-emerald-500 bg-white/10 text-white"
                    : "border-transparent text-gray-300 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <link.icon className="h-5 w-5 shrink-0" />

              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
};

export default OperatorSidebar;

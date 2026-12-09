
import { Bell, Menu, CheckCheck, LoaderCircle, X } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import { logoutOperator } from "@/redux/slice/operatorAuthSlice";
import { operatorLogout } from "@/features/auth/services/authService";
import type { RootState } from "@/redux/store/store";

import type { IOperatorNotification } from "@/types/operatorNotification.types";

import {
  getOperatorNotifications,
  markOperatorNotificationAsRead,
  markAllOperatorNotificationsAsRead,
} from "@/features/operator/service/operatorService";

import { connectSocket, socket } from "@/socket/socket";

interface OperatorNavbarProps {
  onMenuClick?: () => void;
}

const OperatorNavbar = ({ onMenuClick }: OperatorNavbarProps) => {
  const user = useSelector((state: RootState) => state.auth.user);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<
    IOperatorNotification[]
  >([]);

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  const fetchNotifications = useCallback(async () => {
    try {
      setIsLoading(true);

      const result = await getOperatorNotifications();

      setNotifications(result);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      toast.error("Failed to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial notification fetch
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchNotifications();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchNotifications]);

  // Real-time notification listener
  useEffect(() => {
    const handleNewNotification = (
      notification: IOperatorNotification,
    ) => {
      setNotifications((previous) => {
        const alreadyExists = previous.some(
          (item) => item._id === notification._id,
        );

        if (alreadyExists) {
          return previous;
        }

        return [notification, ...previous];
      });

      toast.success("New booking notification received");
    };

    socket.on("notification:new", handleNewNotification);

    connectSocket();

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, []);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleNotificationClick = async (
    notification: IOperatorNotification,
  ) => {
    if (notification.isRead) return;

    try {
      setUpdatingId(notification._id);

      await markOperatorNotificationAsRead(notification._id);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item,
        ),
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      toast.error("Failed to update notification");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setIsMarkingAll(true);

      await markAllOperatorNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

      toast.success("All notifications marked as read");
    } catch (error) {
      console.error("Failed to mark all notifications:", error);
      toast.error("Failed to update notifications");
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleLogout = async () => {
    try {
      await operatorLogout();

      toast.success("Logged out successfully");
      dispatch(logoutOperator());
      navigate("/operator/login");
    } catch (error) {
      toast.error("Operator Logout failed");
      console.log("Operator Logout failed:", error);
    }
  };

  const formatNotificationDate = (date: string) => {
    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return "";
    }

    return notificationDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 sm:h-20 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-700 transition hover:bg-gray-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </button>

        <h1 className="text-base font-semibold text-gray-800 sm:text-lg">
          Operator Panel
        </h1>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        {/* Notification Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => {
              const nextState = !isOpen;
              setIsOpen(nextState);

              if (nextState) {
                void fetchNotifications();
              }
            }}
            className="relative rounded-full p-2 text-gray-600 transition hover:bg-gray-100"
            aria-label="Notifications"
            aria-expanded={isOpen}
          >
            <Bell className="h-6 w-6" />

            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isOpen && (
            <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl sm:top-14">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Notifications
                  </h3>

                  <p className="mt-0.5 text-xs text-gray-500">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      disabled={isMarkingAll}
                      className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
                    >
                      {isMarkingAll ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCheck className="h-4 w-4" />
                      )}
                      <span className="hidden sm:inline">
                        Mark all read
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    aria-label="Close notifications"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Notification List */}
              <div className="max-h-[400px] overflow-y-auto">
                {isLoading && notifications.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-12 text-center">
                    <Bell className="mx-auto h-9 w-9 text-gray-300" />

                    <p className="mt-3 text-sm font-medium text-gray-700">
                      No notifications yet
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      New booking notifications will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification._id}
                      type="button"
                      onClick={() =>
                        handleNotificationClick(notification)
                      }
                      disabled={updatingId === notification._id}
                      className={`flex w-full gap-3 border-b border-gray-100 px-4 py-4 text-left transition hover:bg-gray-50 ${
                        !notification.isRead ? "bg-emerald-50/60" : ""
                      }`}
                    >
                      <div className="mt-1 shrink-0">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-full ${
                            notification.isRead
                              ? "bg-gray-100 text-gray-500"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          <Bell className="h-4 w-4" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-800">
                            {notification.title}
                          </p>

                          {!notification.isRead && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-5 text-gray-600">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-[11px] text-gray-400">
                          {formatNotificationDate(notification.createdAt)}
                        </p>
                      </div>

                      {updatingId === notification._id && (
                        <LoaderCircle className="mt-2 h-4 w-4 animate-spin text-emerald-600" />
                      )}
                    </button>
                  ))
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="border-t border-gray-100 px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => void fetchNotifications()}
                    disabled={isLoading}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
                  >
                    {isLoading ? "Refreshing..." : "Refresh notifications"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {user && (
          <span className="hidden font-semibold text-gray-800 sm:inline">
            Hi, {user.name}
          </span>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full border border-emerald-700 px-4 py-1.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 sm:px-6 sm:py-2 sm:text-base"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default OperatorNavbar;


import { useEffect, useState } from "react";
import { Bell, CalendarDays, LoaderCircle, X } from "lucide-react";

import { getPassengerTripBroadcastMessages } from "../services/passengerService";  
import type { IBroadcastMessage } from "@/types/broadcast.types";

interface PassengerTripMessagesModalProps {
  tripId: string;
  onClose: () => void;
}

const PassengerTripMessagesModal = ({
  tripId,
  onClose,
}: PassengerTripMessagesModalProps) => {
  const [messages, setMessages] = useState<IBroadcastMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchMessages = async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await getPassengerTripBroadcastMessages(tripId);

        if (isMounted) {
          setMessages(response);
        }
      } catch (error) {
        if (isMounted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load trip messages."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchMessages();

    return () => {
      isMounted = false;
    };
  }, [tripId]);

  const getTypeStyle = (type: IBroadcastMessage["type"]) => {
    const styles: Record<IBroadcastMessage["type"], string> = {
      GENERAL: "bg-blue-50 text-blue-700",
      DELAY: "bg-amber-50 text-amber-700",
      CANCELLATION: "bg-red-50 text-red-700",
      BOARDING: "bg-emerald-50 text-emerald-700",
      OTHER: "bg-gray-100 text-gray-700",
    };

    return styles[type] ?? styles.GENERAL;
  };

  const getTypeLabel = (type: IBroadcastMessage["type"]) => {
    return type.charAt(0) + type.slice(1).toLowerCase();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
              <Bell className="h-5 w-5 text-emerald-700" />
            </div>

            <div>
              <h2 className="font-bold text-gray-900">
                Trip Messages
              </h2>
              <p className="text-xs text-gray-500">
                Updates from your bus operator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] min-h-48 overflow-y-auto p-5">
          {loading ? (
            <div className="flex min-h-48 flex-col items-center justify-center">
              <LoaderCircle className="h-8 w-8 animate-spin text-emerald-700" />
              <p className="mt-3 text-sm text-gray-500">
                Loading trip messages...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <Bell className="h-10 w-10 text-gray-300" />

              <h3 className="mt-3 font-semibold text-gray-800">
                No messages for this trip
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Your operator has not sent any updates yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <article
                  key={message._id}
                  className="rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getTypeStyle(message.type)}`}
                    >
                      {getTypeLabel(message.type)}
                    </span>

                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(message.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <h3 className="mt-3 font-bold text-gray-900">
                    {message.title}
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {message.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="border-t bg-gray-50 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gray-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PassengerTripMessagesModal;

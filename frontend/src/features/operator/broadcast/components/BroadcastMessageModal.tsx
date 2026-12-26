
import { useEffect, useState } from "react";
import {
  X,
  Send,
  LoaderCircle,
  MessageSquare,
  Clock,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

import type { ITrip } from "@/types/trip.types";
import type {
  IBroadcastMessage,
  BroadcastMessageType,
} from "@/types/broadcast.types";

import {
  getTripBroadcastMessages,
  sendBroadcastMessage,
} from "../service/broadcastService";

interface BroadcastMessageModalProps {
  open: boolean;
  trip: ITrip | null;
  onClose: () => void;
}

const messageTypeOptions: {
  value: BroadcastMessageType;
  label: string;
  title: string;
}[] = [
  { value: "GENERAL", label: "General Update", title: "Trip Update" },
  { value: "DELAY", label: "Delay Update", title: "Trip Delay Update" },
  {
    value: "CANCELLATION",
    label: "Cancellation",
    title: "Trip Cancellation Notice",
  },
  { value: "BOARDING", label: "Boarding Update", title: "Boarding Update" },
  { value: "OTHER", label: "Other", title: "Important Trip Notice" },
];

const extractMessages = (response: unknown): IBroadcastMessage[] => {
  let current = response;

  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(current)) {
      return current as IBroadcastMessage[];
    }

    if (!current || typeof current !== "object") break;

    const object = current as Record<string, unknown>;

    if (Array.isArray(object.messages)) {
      return object.messages as IBroadcastMessage[];
    }

    current = object.data ?? object.result ?? object.payload;
  }

  return [];
};

const formatDateTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const BroadcastMessageModal = ({
  open,
  trip,
  onClose,
}: BroadcastMessageModalProps) => {
  const [messages, setMessages] = useState<IBroadcastMessage[]>([]);
  const [message, setMessage] = useState("");
  const [type, setType] = useState<BroadcastMessageType>("GENERAL");

  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [hasError, setHasError] = useState(false);

  const fetchMessages = async () => {
    if (!trip?._id) return;

    try {
      setIsLoading(true);
      setHasError(false);

      const response = await getTripBroadcastMessages(trip._id);

      setMessages(extractMessages(response));
    } catch (error) {
      console.error("Failed to fetch broadcast messages:", error);
      setHasError(true);
      toast.error("Failed to load message history");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !trip?._id) return;

    setMessage("");
    setType("GENERAL");
    setMessages([]);

    void fetchMessages();
  }, [open, trip?._id]);

  const handleSendMessage = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trip?._id || !trimmedMessage) {
      toast.error("Please enter a message");
      return;
    }

    const selectedType = messageTypeOptions.find(
      (option) => option.value === type,
    );

    try {
      setIsSending(true);

      await sendBroadcastMessage({
        tripId: trip._id,
        title: selectedType?.title ?? "Trip Update",
        message: trimmedMessage,
        type,
      });

      toast.success("Broadcast message sent successfully");

      setMessage("");

      await fetchMessages();
    } catch (error) {
      console.error("Failed to send broadcast message:", error);
      toast.error("Failed to send broadcast message");
    } finally {
      setIsSending(false);
    }
  };

  if (!open || !trip) return null;

  const routeName = `${trip.routeSnapshot?.origin?.name ?? "Origin"} → ${
    trip.routeSnapshot?.destination?.name ?? "Destination"
  }`;

  const passengerCount = messages[0]?.recipientIds?.length ?? 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSending) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Broadcast Message
            </h2>

            <p className="mt-1 truncate text-xs text-slate-500 sm:text-sm">
              {routeName}
              {" · "}
              {trip.busSnapshot?.registrationNumber ?? "Bus details unavailable"}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Send updates to passengers booked on this trip.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-2 md:overflow-hidden">
          <section className="flex min-h-[250px] flex-col border-b border-slate-200 md:min-h-0 md:border-b-0 md:border-r">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Message History
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Previously sent updates
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {messages.length} messages
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {isLoading ? (
                <div className="flex h-40 items-center justify-center gap-2 text-sm text-slate-400">
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  Loading history...
                </div>
              ) : hasError ? (
                <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-center">
                  <p className="text-sm text-red-600">
                    Unable to load message history.
                  </p>

                  <button
                    type="button"
                    onClick={() => void fetchMessages()}
                    className="mt-2 text-xs font-semibold text-red-700 underline"
                  >
                    Try again
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center text-center">
                  <MessageSquare className="h-10 w-10 text-slate-200" />

                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    No messages yet
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Your sent broadcast messages will appear here.
                  </p>
                </div>
              ) : (
                messages.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800">
                        {item.title}
                      </p>

                      <span className="shrink-0 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                        {item.type}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                      {item.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(item.createdAt)}
                      </span>

                      <span className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Users className="h-3 w-3" />
                        {item.recipientIds?.length ?? 0} passengers
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="flex min-h-[350px] flex-col md:min-h-0">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Compose New Broadcast
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Write an update for passengers on this trip.
              </p>
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex flex-1 flex-col p-4 sm:p-5"
            >
              <div>
                <label
                  htmlFor="broadcast-type"
                  className="text-xs font-semibold text-slate-600"
                >
                  Message Type
                </label>

                <select
                  id="broadcast-type"
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as BroadcastMessageType)
                  }
                  disabled={isSending}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {messageTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 flex flex-1 flex-col">
                <label
                  htmlFor="broadcast-message"
                  className="text-xs font-semibold text-slate-600"
                >
                  Message
                </label>

                <textarea
                  id="broadcast-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  disabled={isSending}
                  required
                  rows={8}
                  maxLength={1000}
                  placeholder="Type your message here... For example: Estimated arrival time is delayed by 20 minutes due to weather conditions."
                  className="mt-2 min-h-36 w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                />

                <p className="mt-2 text-right text-[11px] text-slate-400">
                  {message.length}/1000 characters
                </p>
              </div>

              <div className="mt-4 flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSending}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={isSending || !message.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#15345c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}

                  {isSending ? "Sending..." : "Send Broadcast"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default BroadcastMessageModal;

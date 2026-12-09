
import { useMemo } from "react";
import { DoorOpen, LogOut } from "lucide-react";
import toast from "react-hot-toast";

import type { SeatType } from "@/types/fleet.types";
import type {
  IPassengerSeatLayoutSnapshot,
  IPassengerTripSeat,
} from "@/types/passengerTrip.types";

interface PassengerSeatLayoutProps {
  layout: IPassengerSeatLayoutSnapshot;
  seats: IPassengerTripSeat[];
  selectedSeats: string[];
  onSeatSelect: (seat: IPassengerTripSeat) => void | Promise<void>;
  pendingSeatIds?: string[];
}

type LayoutSeat = IPassengerSeatLayoutSnapshot["seats"][number];
type LayoutElement = IPassengerSeatLayoutSnapshot["elements"][number];
type LayoutDeck = IPassengerSeatLayoutSnapshot["decks"][number];

type SeatState = "AVAILABLE" | "SELECTED" | "BOOKED" | "LOCKED";

const MAX_SELECTABLE_SEATS = 6;
const GAP = 6;

const INK = "#64748b";
const INK_SOFT = "#94a3b8";
const FILL = "#ffffff";
const FILL_SOFT = "#e2e8f0";

const STATE_COLORS: Record<
  SeatState,
  { fill: string; stroke: string; soft: string; text: string }
> = {
  AVAILABLE: {
    fill: FILL,
    stroke: INK,
    soft: FILL_SOFT,
    text: INK,
  },
  SELECTED: {
    fill: "#059669",
    stroke: "#047857",
    soft: "#34d399",
    text: "#ffffff",
  },
  BOOKED: {
    fill: "#fee2e2",
    stroke: "#fca5a5",
    soft: "#fecaca",
    text: "#dc2626",
  },
  LOCKED: {
    fill: "#e5e7eb",
    stroke: "#d1d5db",
    soft: "#d1d5db",
    text: "#6b7280",
  },
};

const seatLabel: Record<SeatType, string> = {
  SLEEPER: "Sleeper",
  SEMI_SLEEPER: "Semi-sleeper (push-back)",
  SEATER: "Seater",
};

const pixels = (count: number, cell: number) =>
  count * cell + (count - 1) * GAP;

const getCellSize = (seats: LayoutSeat[]) => {
  const hasSleeper = seats.some((seat) => seat.type === "SLEEPER");
  const hasOther = seats.some((seat) => seat.type !== "SLEEPER");

  if (hasSleeper && hasOther) {
    return { cellW: 20, cellH: 34 };
  }

  if (hasSleeper && seats.some((seat) => seat.colSpan > seat.rowSpan)) {
    return { cellW: 20, cellH: 62 };
  }

  return { cellW: 36, cellH: 36 };
};

/* ---------------- Seat icons ---------------- */

interface SeatIconProps {
  w: number;
  h: number;
  number?: string;
  state?: SeatState;
}

const SleeperIcon = ({
  w,
  h,
  number,
  state = "AVAILABLE",
}: SeatIconProps) => {
  const c = STATE_COLORS[state];
  const vertical = h > w;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block">
      <rect
        x={1}
        y={1}
        width={w - 2}
        height={h - 2}
        rx={6}
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth={1.4}
      />

      {vertical ? (
        <rect
          x={7}
          y={h - 11}
          width={w - 14}
          height={5}
          rx={2.5}
          fill={c.soft}
          stroke={state === "AVAILABLE" ? INK_SOFT : c.stroke}
          strokeWidth={0.8}
        />
      ) : (
        <rect
          x={w - 11}
          y={6}
          width={5}
          height={h - 12}
          rx={2.5}
          fill={c.soft}
          stroke={state === "AVAILABLE" ? INK_SOFT : c.stroke}
          strokeWidth={0.8}
        />
      )}

      {number && (
        <text
          x={vertical ? w / 2 : (w - 11) / 2}
          y={vertical ? (h - 12) / 2 : h / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={10}
          fontWeight={600}
          fill={c.text}
        >
          {number}
        </text>
      )}
    </svg>
  );
};

const SeaterIcon = ({
  w,
  h,
  number,
  state = "AVAILABLE",
}: SeatIconProps) => {
  const c = STATE_COLORS[state];

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 40 40"
      preserveAspectRatio="xMidYMid meet"
      className="block"
    >
      <g fill={c.fill} stroke={c.stroke} strokeWidth={1.5}>
        <rect x={9} y={3} width={22} height={15} rx={4} />
        <rect x={3.5} y={13} width={6} height={21} rx={3} />
        <rect x={30.5} y={13} width={6} height={21} rx={3} />
        <rect x={9} y={20} width={22} height={14} rx={4} />
      </g>

      {number && (
        <text
          x={20}
          y={27.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={9}
          fontWeight={700}
          fill={c.text}
        >
          {number}
        </text>
      )}
    </svg>
  );
};

const SemiSleeperIcon = ({
  w,
  h,
  number,
  state = "AVAILABLE",
}: SeatIconProps) => {
  const c = STATE_COLORS[state];

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 40 40"
      preserveAspectRatio="xMidYMid meet"
      className="block"
    >
      <g fill={c.fill} stroke={c.stroke} strokeWidth={1.5}>
        <rect
          x={12}
          y={1.5}
          width={16}
          height={5.5}
          rx={2.75}
          fill={c.soft}
        />
        <path d="M9 10 Q9 8 11 8 H29 Q31 8 31 10 V21 H9 Z" />
        <rect x={3.5} y={15} width={5.5} height={19} rx={2.75} />
        <rect x={31} y={15} width={5.5} height={19} rx={2.75} />
        <rect x={9} y={22.5} width={22} height={11.5} rx={3.5} />
        <rect x={13} y={36} width={14} height={3} rx={1.5} fill={c.soft} />
      </g>

      <g
        fill="none"
        stroke={c.text}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 17.5 Q20 12 25 17.5" />
        <path d="M24.34 14.56 L25 17.5 L22.12 16.6" />
      </g>

      {number && (
        <text
          x={20}
          y={28.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={8.5}
          fontWeight={700}
          fill={c.text}
        >
          {number}
        </text>
      )}
    </svg>
  );
};

const SeatIcon = ({
  type,
  ...props
}: SeatIconProps & { type: SeatType }) => {
  if (type === "SLEEPER") return <SleeperIcon {...props} />;
  if (type === "SEMI_SLEEPER") return <SemiSleeperIcon {...props} />;

  return <SeaterIcon {...props} />;
};

/* ---------------- Layout elements ---------------- */

const SteeringWheel = ({ size = 26 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={INK_SOFT}
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M2 12h7.5M14.5 12H22M12 14.5V22" />
  </svg>
);

const ElementTile = ({
  element,
  narrow,
}: {
  element: LayoutElement;
  narrow: boolean;
}) => {
  const base =
    "flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-md border border-slate-300 bg-slate-100 text-[10px] font-semibold leading-tight text-slate-500";

  switch (element.type) {
    case "DRIVER":
      return (
        <div
          className="flex h-full w-full items-center justify-center"
          title="Driver"
        >
          <SteeringWheel />
        </div>
      );

    case "DOOR":
      return (
        <div className={base} title="Door">
          <DoorOpen className="h-3.5 w-3.5" />
          {!narrow && (element.label || "Door")}
        </div>
      );

    case "EMERGENCY_EXIT":
      return (
        <div className={base} title="Emergency exit">
          <LogOut className="h-3.5 w-3.5" />
          {!narrow && "Exit"}
        </div>
      );

    case "TOILET":
      return (
        <div className={base} title="Toilet">
          WC
        </div>
      );

    case "STAIRCASE":
      return (
        <div
          className={base}
          title="Staircase"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent 0 5px, rgba(100,116,139,0.25) 5px 6px)",
          }}
        >
          {!narrow && "Stairs"}
        </div>
      );

    default:
      return null;
  }
};

const gridPosition = (item: {
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
}) => ({
  gridColumn: `${item.col} / span ${item.colSpan}`,
  gridRow: `${item.row} / span ${item.rowSpan}`,
});

/* ---------------- Deck ---------------- */

const DeckView = ({
  deck,
  seats,
  elements,
  cellW,
  cellH,
  showWheelInHeader,
  selectedSeats,
  pendingSeatIds,
  getTripSeat,
  getSeatState,
  onSeatSelect,
}: {
  deck: LayoutDeck;
  seats: LayoutSeat[];
  elements: LayoutElement[];
  cellW: number;
  cellH: number;
  showWheelInHeader: boolean;
  selectedSeats: string[];
  pendingSeatIds: string[];
  getTripSeat: (seatId: string) => IPassengerTripSeat | undefined;
  getSeatState: (seat: IPassengerTripSeat) => SeatState;
  onSeatSelect: (seat: IPassengerTripSeat) => void | Promise<void>;
}) => (
  <div className="rounded-2xl bg-slate-50 p-3">
    <div className="mb-3 flex items-center justify-between px-1">
      <h4 className="text-sm font-bold text-slate-800">
        {deck.name === "LOWER" ? "Lower deck" : "Upper deck"}
      </h4>

      {showWheelInHeader && <SteeringWheel size={28} />}
    </div>

    <div className="rounded-2xl border border-slate-300 bg-white p-3">
      <div
        className="grid"
        style={{
          gap: GAP,
          gridTemplateColumns: `repeat(${deck.cols}, ${cellW}px)`,
          gridTemplateRows: `repeat(${deck.rows}, ${cellH}px)`,
        }}
      >
        {elements.map((element) => (
          <div key={element.elementId} style={gridPosition(element)}>
            <ElementTile
              element={element}
              narrow={pixels(element.colSpan, cellW) < 40}
            />
          </div>
        ))}

        {seats.map((layoutSeat) => {
          const seat = getTripSeat(layoutSeat.seatId);

          if (!seat) return null;

          const state = getSeatState(seat);
          const isSelected = selectedSeats.includes(seat.seatId);
          const isPending = pendingSeatIds.includes(seat.seatId);
          const limitReached =
            selectedSeats.length >= MAX_SELECTABLE_SEATS;

          // Own selected LOCKED seats remain clickable so they can be released.
          // Other passengers' locked seats and booked seats stay disabled.
          const isUnavailable =
            seat.status === "BOOKED" ||
            (seat.status === "LOCKED" && !isSelected);

          const isDisabled = isUnavailable || isPending;
          const type = layoutSeat.type as SeatType;

          return (
            <button
              key={seat.seatId}
              type="button"
              disabled={isDisabled}
              onClick={() => {
                if (!isSelected && limitReached) {
                  toast.error("You can select a maximum of 6 seats", {
                    id: "seat-selection-limit",
                  });
                  return;
                }

                void onSeatSelect(seat);
              }}
              aria-pressed={isSelected}
              aria-label={`${seat.seatNumber} ${state.toLowerCase()}`}
              className={`flex items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isDisabled
                  ? "cursor-not-allowed"
                  : "cursor-pointer hover:-translate-y-0.5"
              } ${isPending ? "opacity-50" : ""}`}
              style={gridPosition(layoutSeat)}
              title={`${seat.seatNumber} · ${seatLabel[type]} · ${
                isPending ? "processing" : state.toLowerCase()
              }`}
            >
              <SeatIcon
                type={type}
                state={state}
                w={pixels(layoutSeat.colSpan, cellW)}
                h={pixels(layoutSeat.rowSpan, cellH)}
                number={seat.seatNumber}
              />
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

/* ---------------- Main component ---------------- */

const PassengerSeatLayout = ({
  layout,
  seats,
  selectedSeats,
  onSeatSelect,
  pendingSeatIds = [],
}: PassengerSeatLayoutProps) => {
  const seatMap = useMemo(
    () => new Map(seats.map((seat) => [seat.seatId, seat])),
    [seats]
  );

  const counts = useMemo(() => {
    const result: Record<SeatType, number> = {
      SLEEPER: 0,
      SEMI_SLEEPER: 0,
      SEATER: 0,
    };

    layout.seats.forEach((seat) => {
      const type = seat.type as SeatType;

      if (type in result) {
        result[type] += 1;
      }
    });

    return result;
  }, [layout.seats]);

  const { cellW, cellH } = useMemo(
    () => getCellSize(layout.seats),
    [layout.seats]
  );

  const decks = useMemo(
    () =>
      [...layout.decks].sort((a, b) =>
        a.name === b.name ? 0 : a.name === "LOWER" ? -1 : 1
      ),
    [layout.decks]
  );

  const lowerHasDriver = layout.elements.some(
    (element) => element.type === "DRIVER" && element.deck === "LOWER"
  );

  const legendTypes = (Object.keys(seatLabel) as SeatType[]).filter(
    (type) => counts[type] > 0
  );

  const getSeatState = (seat: IPassengerTripSeat): SeatState => {
    if (seat.status === "BOOKED") return "BOOKED";

    // Check selected first because the current user's own Redis lock
    // can also appear as LOCKED in the trip response.
    if (selectedSeats.includes(seat.seatId)) {
      return "SELECTED";
    }

    if (seat.status === "LOCKED") return "LOCKED";

    return "AVAILABLE";
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Select up to {MAX_SELECTABLE_SEATS} seats per booking.
        </p>

        <p className="text-sm font-semibold text-emerald-700">
          {selectedSeats.length}/{MAX_SELECTABLE_SEATS} selected
        </p>
      </div>

      <div className="flex flex-wrap items-start justify-center gap-4 overflow-x-auto">
        {decks.map((deck) => (
          <DeckView
            key={deck.name}
            deck={deck}
            seats={layout.seats.filter((seat) => seat.deck === deck.name)}
            elements={layout.elements.filter(
              (element) => element.deck === deck.name
            )}
            cellW={cellW}
            cellH={cellH}
            showWheelInHeader={deck.name === "LOWER" && !lowerHasDriver}
            selectedSeats={selectedSeats}
            pendingSeatIds={pendingSeatIds}
            getTripSeat={(seatId) => seatMap.get(seatId)}
            getSeatState={getSeatState}
            onSeatSelect={onSeatSelect}
          />
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-3">
        {legendTypes.map((type) => (
          <span
            key={type}
            className="inline-flex items-center gap-2 text-[11px] text-slate-600"
          >
            <SeatIcon
              type={type}
              w={type === "SLEEPER" ? 22 : 24}
              h={type === "SLEEPER" ? 30 : 24}
            />
            {seatLabel[type]} ({counts[type]})
          </span>
        ))}

        <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
          <span className="h-4 w-4 rounded border border-slate-500 bg-white" />
          Available
        </span>

        <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
          <span className="h-4 w-4 rounded border border-emerald-700 bg-emerald-600" />
          Selected
        </span>

        <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
          <span className="h-4 w-4 rounded border border-red-300 bg-red-100" />
          Booked
        </span>

        <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
          <span className="h-4 w-4 rounded border border-gray-300 bg-gray-200" />
          Locked
        </span>

        {layout.elements.some(
          (element) => element.type === "EMERGENCY_EXIT"
        ) && (
          <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
            <LogOut className="h-3.5 w-3.5 text-slate-500" />
            Emergency exit
          </span>
        )}

        {layout.elements.some((element) => element.type === "TOILET") && (
          <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
            <span className="rounded border border-slate-300 bg-slate-100 px-1 text-[10px] font-semibold text-slate-500">
              WC
            </span>
            Toilet
          </span>
        )}

        {layout.elements.some((element) => element.type === "DOOR") && (
          <span className="inline-flex items-center gap-2 text-[11px] text-slate-600">
            <DoorOpen className="h-3.5 w-3.5 text-slate-500" />
            Door
          </span>
        )}
      </div>
    </div>
  );
};

export default PassengerSeatLayout;

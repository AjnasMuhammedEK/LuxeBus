
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

import type {
  IPassengerBooking,
  IPassengerTrip,
} from "@/types/passengerTrip.types";

const COLORS = {
  navy: "#0B1F3A",
  gold: "#C9A227",
  ink: "#1E293B",
  grey: "#64748B",
  line: "#E2E8F0",
  soft: "#F8FAFC",
  white: "#FFFFFF",
  green: "#166534",
  greenBg: "#DCFCE7",
};

const MARGIN = 12;

export const generatePassengerTicketPdf = async (
  booking: IPassengerBooking,
  trip: IPassengerTrip,
): Promise<void> => {
  if (!booking.ticketQrToken) {
    throw new Error("Ticket QR code is unavailable");
  }

  const pdf = new jsPDF("p", "mm", "a4");

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const right = pageWidth - MARGIN;

  const qrImage = await QRCode.toDataURL(
    `LUXEBUS:TICKET:${booking.ticketQrToken}`,
    {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 600,
      type: "image/png",
    },
  );

  const departureDate = new Date(trip.departureAt).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  );

  const busName = [
    trip.busSnapshot.manufacturer,
    trip.busSnapshot.model,
  ]
    .filter(Boolean)
    .join(" ");

  const formatAmount = (amount: number) =>
    `INR ${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatSeatType = (type: string) =>
    type
      .toLowerCase()
      .split(/[_\s]+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const setText = (
    value: string | string[],
    x: number,
    y: number,
    options: {
      size?: number;
      color?: string;
      bold?: boolean;
      align?: "left" | "center" | "right";
    } = {},
  ) => {
    pdf.setFont("helvetica", options.bold ? "bold" : "normal");
    pdf.setFontSize(options.size ?? 9);
    pdf.setTextColor(options.color ?? COLORS.ink);
    pdf.text(value, x, y, {
      align: options.align ?? "left",
      lineHeightFactor: 1.15,
    });
  };

  const wrapText = (
    value: string,
    width: number,
    size: number,
    bold = false,
  ) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    return pdf.splitTextToSize(value || "—", width);
  };

  const drawCard = (
    x: number,
    y: number,
    width: number,
    height: number,
    fill = COLORS.white,
  ) => {
    pdf.setFillColor(fill);
    pdf.setDrawColor(COLORS.line);
    pdf.setLineWidth(0.3);
    pdf.roundedRect(x, y, width, height, 2, 2, "FD");
  };

  const drawSectionTitle = (title: string, y: number) => {
    pdf.setFillColor(COLORS.gold);
    pdf.roundedRect(MARGIN, y - 3, 1.2, 4, 0.4, 0.4, "F");

    setText(title, MARGIN + 4, y, {
      size: 9.5,
      bold: true,
      color: COLORS.navy,
    });
  };

  pdf.setFillColor(COLORS.navy);
  pdf.rect(0, 0, pageWidth, 32, "F");

  pdf.setFillColor(COLORS.gold);
  pdf.rect(0, 32, pageWidth, 1.2, "F");

  setText("LuxeBus", MARGIN, 15, {
    size: 21,
    bold: true,
    color: COLORS.gold,
  });

  setText("Your journey, our priority.", MARGIN, 22, {
    size: 8,
    color: "#CBD5E1",
  });

  setText("E-TICKET", MARGIN, 28, {
    size: 7,
    bold: true,
    color: COLORS.white,
  });

  setText("BOOKING REFERENCE", right, 10, {
    size: 6.5,
    color: "#CBD5E1",
    align: "right",
  });

  setText(booking.bookingReference, right, 17, {
    size: 13,
    bold: true,
    color: COLORS.white,
    align: "right",
  });

  pdf.setFillColor(COLORS.greenBg);
  pdf.roundedRect(right - 34, 21, 34, 7, 3.5, 3.5, "F");

  setText("CONFIRMED", right - 17, 25.7, {
    size: 7,
    bold: true,
    color: COLORS.green,
    align: "center",
  });

  let y = 39;

  const origin = wrapText(
    trip.routeSnapshot.origin.name,
    62,
    13,
    true,
  );

  const destination = wrapText(
    trip.routeSnapshot.destination.name,
    62,
    13,
    true,
  );

  drawCard(MARGIN, y, contentWidth, 43, COLORS.soft);

  setText("FROM", MARGIN + 6, y + 8, {
    size: 6.5,
    color: COLORS.grey,
  });

  setText("TO", right - 6, y + 8, {
    size: 6.5,
    color: COLORS.grey,
    align: "right",
  });

  setText(origin.slice(0, 2), MARGIN + 6, y + 16, {
    size: 13,
    bold: true,
    color: COLORS.navy,
  });

  setText(destination.slice(0, 2), right - 6, y + 16, {
    size: 13,
    bold: true,
    color: COLORS.navy,
    align: "right",
  });

  const centre = pageWidth / 2;

  pdf.setDrawColor(COLORS.gold);
  pdf.setFillColor(COLORS.gold);
  pdf.setLineWidth(0.5);
  pdf.line(centre - 10, y + 14, centre + 8, y + 14);
  pdf.circle(centre - 11, y + 14, 1, "F");

  pdf.triangle(
    centre + 7,
    y + 12,
    centre + 7,
    y + 16,
    centre + 11,
    y + 14,
    "F",
  );

  pdf.setDrawColor(COLORS.line);
  pdf.line(MARGIN + 6, y + 25, right - 6, y + 25);

  const stats = [
    ["DATE", departureDate],
    ["DEPARTURE", trip.departureTime || "—"],
    ["SEATS", String(booking.seats.length)],
  ];

  const statWidth = (contentWidth - 12) / 3;

  stats.forEach(([label, value], index) => {
    const x = MARGIN + 6 + index * statWidth;

    setText(label, x, y + 32, {
      size: 6,
      color: COLORS.grey,
    });

    setText(value, x, y + 39, {
      size: 8,
      bold: true,
      color: COLORS.navy,
    });
  });

  y = 89;

  drawSectionTitle("BOARDING PASS", y);

  y += 5;

  const passHeight = 59;
  const stubWidth = 54;
  const stubX = right - stubWidth;
  const detailWidth = contentWidth - stubWidth - 17;

  drawCard(MARGIN, y, contentWidth, passHeight);

  const details = [
    {
      label: "SEAT NUMBERS",
      value: booking.seats.map((seat) => seat.seatNumber).join(", "),
      size: 12,
    },
    {
      label: "TRAVEL OPERATOR",
      value: booking.operatorId?.legalEntityName || "—",
      size: 9,
    },
    {
      label: "BUS",
      value: busName || "Bus details unavailable",
      size: 9,
    },
    {
      label: "REGISTRATION NUMBER",
      value: trip.busSnapshot.registrationNumber || "—",
      size: 9,
    },
  ];

  let detailY = y + 8;

  details.forEach((item) => {
    const lines = wrapText(item.value, detailWidth, item.size, true);

    setText(item.label, MARGIN + 6, detailY, {
      size: 6.3,
      color: COLORS.grey,
    });

    setText(lines.slice(0, 2), MARGIN + 6, detailY + 5, {
      size: item.size,
      bold: true,
      color: COLORS.navy,
    });

    detailY += 12;
  });

  pdf.setDrawColor("#CBD5E1");
  pdf.setLineWidth(0.4);
  pdf.setLineDashPattern([1.2, 1.2], 0);
  pdf.line(stubX, y + 4, stubX, y + passHeight - 4);
  pdf.setLineDashPattern([], 0);

  const qrSize = 39;
  const qrCentre = stubX + stubWidth / 2;

  pdf.addImage(
    qrImage,
    "PNG",
    qrCentre - qrSize / 2,
    y + 3,
    qrSize,
    qrSize,
  );

  setText("SCAN TO BOARD", qrCentre, y + 47, {
    size: 7,
    bold: true,
    color: COLORS.navy,
    align: "center",
  });

  setText("Ticket verification", qrCentre, y + 53, {
    size: 6,
    color: COLORS.grey,
    align: "center",
  });

  y += passHeight + 8;

  drawSectionTitle("BOARDING & DROPPING DETAILS", y);

  y += 5;

  const pointWidth = contentWidth / 2 - 14;

  const points = [
    {
      label: "BOARDING POINT",
      point: booking.boardingPoint,
    },
    {
      label: "DROPPING POINT",
      point: booking.droppingPoint,
    },
  ].map(({ label, point }) => ({
    label,
    name: wrapText(point.name, pointWidth, 9, true),
    address: wrapText(point.address, pointWidth, 7),
  }));

  drawCard(MARGIN, y, contentWidth, 35, COLORS.soft);

  points.forEach((point, index) => {
    const x = MARGIN + 6 + index * (contentWidth / 2);

    setText(point.label, x, y + 8, {
      size: 6.2,
      color: COLORS.grey,
    });

    setText(point.name.slice(0, 2), x, y + 15, {
      size: 9,
      bold: true,
      color: COLORS.navy,
    });

    setText(point.address.slice(0, 2), x, y + 22, {
      size: 7,
      color: COLORS.grey,
    });
  });

  y += 43;

  drawSectionTitle("SEAT DETAILS", y);

  autoTable(pdf, {
    startY: y + 5,
    margin: {
      left: MARGIN,
      right: MARGIN,
      bottom: 8,
    },
    head: [["SEAT NUMBER", "SEAT TYPE", "FARE"]],
    body: booking.seats.map((seat) => [
      seat.seatNumber,
      formatSeatType(seat.type),
      formatAmount(seat.fare),
    ]),
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8,
      textColor: COLORS.ink,
      cellPadding: {
        top: 2,
        bottom: 2,
        left: 4,
        right: 4,
      },
      lineColor: COLORS.line,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: COLORS.navy,
      textColor: COLORS.white,
      fontStyle: "bold",
      fontSize: 7,
    },
    alternateRowStyles: {
      fillColor: COLORS.soft,
    },
    didParseCell: (data) => {
      if (data.column.index === 2) {
        data.cell.styles.halign = "right";
      }
    },
  });

  y = (
    pdf as jsPDF & {
      lastAutoTable: {
        finalY: number;
      };
    }
  ).lastAutoTable.finalY + 4;

  drawCard(MARGIN, y, contentWidth, 16, COLORS.soft);

  setText("TOTAL AMOUNT PAID", MARGIN + 5, y + 6, {
    size: 7,
    bold: true,
    color: COLORS.grey,
  });

  setText("Payment Successful", MARGIN + 5, y + 11, {
    size: 7,
    color: COLORS.green,
  });

  setText(formatAmount(booking.totalAmount), right - 5, y + 10, {
    size: 13,
    bold: true,
    color: COLORS.navy,
    align: "right",
  });

  const footerY = pageHeight - 10;

  pdf.setDrawColor(COLORS.line);
  pdf.line(MARGIN, footerY - 5, right, footerY - 5);

  setText("Thank you for choosing LuxeBus!", MARGIN, footerY, {
    size: 7.5,
    bold: true,
    color: COLORS.navy,
  });

  setText("Have a safe journey.", right, footerY, {
    size: 7,
    color: COLORS.grey,
    align: "right",
  });

  if (pdf.getNumberOfPages() > 1) {
    throw new Error(
      "Ticket details exceed the one-page layout. Please reduce the number of seats or address length.",
    );
  }

  pdf.save(`LuxeBus_Ticket_${booking.bookingReference}.pdf`);
};

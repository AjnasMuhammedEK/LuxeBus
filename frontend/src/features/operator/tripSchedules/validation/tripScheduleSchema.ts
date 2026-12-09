
import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value: string): boolean => {
  if (!dateRegex.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const getTodayDate = (): string => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const tripScheduleSchema = z
  .object({
    routeId: z
      .string()
      .min(1, "Please select a route"),

    busId: z
      .string()
      .min(1, "Please select a bus"),

    driverId: z
      .string()
      .min(1, "Please select a driver"),

    conductorId: z
      .string()
      .min(1, "Please select a conductor"),

    departureTime: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Please enter a valid departure time",
      ),

    tripDates: z
      .array(
        z.string().regex(dateRegex, "Invalid date format"),
      )
      .min(1, "Please select at least one trip date")
      .max(180, "You cannot select more than 180 trip dates"),

    ticketPrice: z
      .number({
        error: "Please enter a valid ticket price",
      })
      .finite("Enter a valid ticket price")
      .positive("Ticket price must be greater than zero")
      .max(100000, "Ticket price cannot exceed ₹1,00,000"),
  })
  .superRefine((data, ctx) => {
    const today = getTodayDate();

    const uniqueDates = new Set(data.tripDates);

    if (uniqueDates.size !== data.tripDates.length) {
      ctx.addIssue({
        code: "custom",
        path: ["tripDates"],
        message: "Duplicate trip dates are not allowed",
      });
    }

    data.tripDates.forEach((date, index) => {
      if (!isValidDate(date)) {
        ctx.addIssue({
          code: "custom",
          path: ["tripDates", index],
          message: "Please enter a valid trip date",
        });

        return;
      }

      if (date < today) {
        ctx.addIssue({
          code: "custom",
          path: ["tripDates", index],
          message: "Trip date cannot be in the past",
        });
      }
    });
  });

export type TripScheduleFormValues = z.infer<
  typeof tripScheduleSchema
>;

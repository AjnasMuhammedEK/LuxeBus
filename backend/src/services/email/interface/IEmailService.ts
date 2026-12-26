import type { IBooking } from "../../../types/booking";

export interface IEmailService {
  sendOtpEmail(email: string, otp: string): Promise<void>;

  sendBookingConfirmationEmail(
    email: string,
    passengerName: string,
    booking: IBooking,
  ): Promise<void>;
}
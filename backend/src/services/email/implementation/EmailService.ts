import nodemailer, { Transporter } from "nodemailer";
import dotenv from "dotenv";
import { IEmailService } from "../interface/IEmailService";
import { IBooking } from "../../../types/booking";
import  QRCode from "qrcode";
dotenv.config();

export class EmailService implements IEmailService {
  private _transporter: Transporter;
  private _fromEmail: string;

  constructor() {
    this._fromEmail = process.env.NODEMAILER_EMAIL as string;

    this._transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.NODEMAILER_EMAIL,
        pass: process.env.NODEMAILER_PASSWORD,
      },
    });
  }

  async sendOtpEmail(email: string, otp: string): Promise<void> {
    const mailOptions = {
      from: this._fromEmail,
      to: email,
      subject: "LuxeBus - Email Verification OTP",
      html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 10px;">
                
                <h2 style="color: #0B1F3A; text-align: center;">
                Welcome to LuxeBus
                </h2>

                <p>Hello,</p>


                <p>
                Thank you for choosing <strong>LuxeBus</strong>.
                Please use the following One-Time Password (OTP) to verify your email address.
                </p>

                <div style="text-align: center; margin: 30px 0;">
                <h1 style="color: #C9A227; letter-spacing: 6px;">
                    ${otp}
                </h1>
                </div>

                <p>
                This OTP is valid for <strong>2 minutes</strong>.
                </p>

                <p>
                For your security, please do not share this OTP with anyone.
                </p>

                <hr style="margin: 30px 0;">

                <p style="font-size: 14px; color: gray;">
                Regards,<br>
                <strong>LuxeBus Team</strong><br>
                Premium Bus Booking Platform
                </p>

            </div>
            `,
    };

    try {
      await this._transporter.sendMail(mailOptions);
      console.log(`OTP sent successfully to ${email}`);
    } catch (error) {
      console.error("Error while sending OTP email:", error);
      throw error;
    }
  }

  async sendBookingConfirmationEmail(
    email: string,
    passengerName: string,
    booking: IBooking,
  ): Promise<void> {
    if (!booking.ticketQrToken) {
      throw new Error("Booking QR token is missing");
    }

    const qrValue = `LUXEBUS:TICKET:${booking.ticketQrToken}`;

    const qrBuffer = await QRCode.toBuffer(qrValue, {
      type: "png",
      errorCorrectionLevel: "H",
      margin: 2,
      width: 300,
    });

    const seats = booking.seats.map((seat) => seat.seatNumber).join(", ");

    const mailOptions = {
      from: this._fromEmail,
      to: email,
      subject: `LuxeBus - Booking Confirmed (${booking.bookingReference})`,
      attachments: [
        {
          filename: "luxebus-ticket-qr.png",
          content: qrBuffer,
          cid: "luxebus-ticket-qr",
        },
      ],
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e5e5e5; border-radius: 12px; color: #333;">

        <div style="background: #0B1F3A; padding: 20px; text-align: center; border-radius: 8px;">
          <h1 style="color: #C9A227; margin: 0;">LuxeBus</h1>
          <p style="color: white; margin-bottom: 0;">Booking Confirmed!</p>
        </div>

        <h2>Hello ${passengerName},</h2>

        <p>Your payment was successful and your bus booking is confirmed.</p>

        <div style="background: #f7f7f7; padding: 18px; border-radius: 8px;">
          <h3 style="color: #0B1F3A;">Booking Details</h3>

          <p><strong>Booking Reference:</strong> ${booking.bookingReference}</p>
          <p><strong>Seats:</strong> ${seats}</p>
          <p><strong>Boarding Point:</strong> ${booking.boardingPoint.name}</p>
          <p><strong>Boarding Address:</strong> ${booking.boardingPoint.address}</p>
          <p><strong>Dropping Point:</strong> ${booking.droppingPoint.name}</p>
          <p><strong>Dropping Address:</strong> ${booking.droppingPoint.address}</p>
          <p><strong>Total Amount:</strong> ${booking.currency} ${booking.totalAmount.toFixed(2)}</p>
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <h3 style="color: #0B1F3A;">Your Ticket QR Code</h3>
          <img
            src="cid:luxebus-ticket-qr"
            alt="LuxeBus Ticket QR Code"
            width="220"
            height="220"
          />
          <p style="font-size: 13px; color: #666;">
            Show this QR code to the bus staff when boarding.
          </p>
        </div>

        <hr style="border: none; border-top: 1px solid #eee;">

        <p style="font-size: 13px; color: #777; text-align: center;">
          Thank you for choosing LuxeBus.<br>
          Regards, LuxeBus Team
        </p>

      </div>
    `,
    };

    await this._transporter.sendMail(mailOptions);

    console.log(`Booking confirmation email sent to ${email}`);
  }
}

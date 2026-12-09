
import { injectable, inject } from "inversify";

import { TYPES } from "../../../../DI/types";

import type { IBookingRepository } from "../../../../repositories/booking/interfaces/IBookingRepository";
import type { IPaymentService } from "../interfaces/IPaymentService";

@injectable()
export class RefundPollingService {
  private timer: ReturnType<typeof setInterval> | null = null;
  private isChecking = false;

  constructor(
    @inject(TYPES.BookingRepository)
    private bookingRepository: IBookingRepository,

    @inject(TYPES.PaymentService)
    private paymentService: IPaymentService,
  ) {}

  start(): void { 
    if (this.timer) {
      return;
    }

    console.log("Refund polling started");

    
    this.checkRefunds();

 
    this.timer = setInterval(() => {
      this.checkRefunds();
    }, 60 * 1000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async checkRefunds(): Promise<void> {
     
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;

    try {
       
      const bookings =await this.bookingRepository.findPendingRefundBookings(50);

      for (const booking of bookings) {
        const refundId = booking.refund?.razorpayRefundId;

        if (!refundId) {
          continue;
        }

       
        const result =await this.paymentService.fetchRefundStatus(refundId);

        if (!result.success || !result.data) {
          continue;
        }

        const status = result.data.status.toLowerCase();

        if (status === "processed") {
          await this.bookingRepository.markRefundProcessed(refundId);

          console.log("Refund processed:", refundId);
        } else if (status === "failed") {
          await this.bookingRepository.markRefundFailed(
            refundId,
            "Razorpay confirmed that the refund failed",
          );

          console.log("Refund failed:", refundId);
        }
 
      }
    } catch (error) {
      console.error("Refund checking error:", error);
    } finally {
      this.isChecking = false;
    }
  }
}

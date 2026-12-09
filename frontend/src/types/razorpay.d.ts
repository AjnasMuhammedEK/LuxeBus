export {};

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }

  interface RazorpayOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    handler: (response: RazorpayPaymentResponse) => void | Promise<void>;
    modal?: {
      ondismiss?: () => void;
    };
    theme?: {
      color?: string;
    };
  }

  interface RazorpayInstance {
    open: () => void;
    on: (
      event: "payment.failed",
      handler: (response: RazorpayPaymentFailure) => void,
    ) => void;
  }

  interface RazorpayPaymentResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }

  interface RazorpayPaymentFailure {
    error: {
      code: string;
      description: string;
      source: string;
      step: string;
      reason: string;
      metadata?: {
        order_id?: string;
        payment_id?: string;
      };
    };
  }
}
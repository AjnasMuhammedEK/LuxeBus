
import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, Loader2, X } from "lucide-react";

interface StaffQrScannerProps {
  isOpen: boolean;
  canScan: boolean;
  verifying: boolean;
  onToggle: () => void;
  onScan: (qrToken: string) => Promise<void>;
  onClose: () => void;
}

type CameraViewProps = Pick<StaffQrScannerProps, "onScan" | "onClose">;

const StaffQrScanner = ({
  isOpen,
  canScan,
  verifying,
  onToggle,
  onScan,
  onClose,
}: StaffQrScannerProps) => (
  <section className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
    <div className="flex flex-col items-center px-4 py-5 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1F3A] shadow-md">
        <Camera className="text-[#C9A227]" size={26} />
      </div>

      <h3 className="mt-3 text-base font-semibold text-gray-900">
        QR Code Verification
      </h3>

      <p className="mt-1 max-w-sm text-sm text-gray-500">
        Scan the passenger's ticket QR code to verify the ticket and
        view passenger details. You can mark the passenger as boarded
        after verification.
      </p>

      {canScan && (
        <button
          type="button"
          onClick={onToggle}
          disabled={verifying}
          className={`mt-4 flex w-full max-w-md items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 ${
            isOpen
              ? "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              : "bg-[#0B1F3A] text-white shadow-md hover:bg-[#16365c]"
          }`}
        >
          {verifying ? (
            <Loader2 size={18} className="animate-spin" />
          ) : isOpen ? (
            <X size={18} />
          ) : (
            <Camera size={18} />
          )}

          {isOpen ? "Close QR Scanner" : "Open QR Scanner"}
        </button>
      )}
    </div>

    {isOpen && canScan && (
      <div className="border-t border-gray-200 p-3 sm:p-5">
        <CameraView onScan={onScan} onClose={onClose} />
      </div>
    )}
  </section>
);

const CameraView = ({ onScan, onClose }: CameraViewProps) => {
  const scannerId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const onScanRef = useRef(onScan);

  const [starting, setStarting] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let mounted = true;
    let startPromise: Promise<void> = Promise.resolve();

    const host = document.getElementById(scannerId);
    const scanner = new Html5Qrcode(scannerId);

    scannerRef.current = scanner;

    const startScanner = async () => {
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1,
          },
          async (decodedText) => {
            if (processingRef.current) return;

            processingRef.current = true;

            if (mounted) {
              setProcessing(true);
              setError("");
            }

            try {
              const scannedValue = decodedText.trim();

              const qrMatch = scannedValue.match(
                /^LUXEBUS:TICKET:([a-fA-F0-9]{64})$/i,
              );

              if (!qrMatch) {
                throw new Error("Invalid LuxeBus ticket QR code");
              }

              const qrToken = qrMatch[1];

              if (scanner.isScanning) {
                await scanner.stop();
              }

              await onScanRef.current(qrToken);
            } catch (scanError) {
              if (mounted) {
                setError(
                  scanError instanceof Error
                    ? scanError.message
                    : "QR verification failed",
                );

                setProcessing(false);
              }

              processingRef.current = false;
            }
          },
          () => {},
        );

        if (mounted) {
          setStarting(false);
        }
      } catch (startError) {
        if (mounted) {
          setStarting(false);

          setError(
            startError instanceof Error
              ? startError.message
              : "Unable to access camera",
          );
        }
      }
    };

    const startTimer = window.setTimeout(() => {
      startPromise = startScanner();
    }, 0);

    return () => {
      mounted = false;

      window.clearTimeout(startTimer);

      const stopScanner = async () => {
        try {
          if (scanner.isScanning) {
            await scanner.stop();
          }
        } catch {
          // Camera may already be stopped.
        }

        try {
          scanner.clear();
        } catch {
          // Scanner may already be cleared.
        }

        scannerRef.current = null;
      };

      const releaseCamera = () => {
        const stream = host?.querySelector("video")?.srcObject;

        if (!(stream instanceof MediaStream)) return false;

        stream.getTracks().forEach((track) => track.stop());

        return true;
      };

      if (!scanner.isScanning && !releaseCamera()) {
        const releaseTimer = window.setInterval(() => {
          if (releaseCamera()) {
            window.clearInterval(releaseTimer);
          }
        }, 100);

        void startPromise.then(() => {
          window.clearInterval(releaseTimer);
        });
      }

      void startPromise.then(stopScanner);
    };
  }, [scannerId]);

  const isLive = !starting && !processing && !error;

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-[#0B1F3A] shadow-lg">
      <style>{`
        @keyframes qr-scan-line {
          0%, 100% { top: 6%; }
          50% { top: 94%; }
        }
      `}</style>

      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="font-semibold text-white">
            Scan Passenger QR
          </h3>

          <div className="mt-1 flex items-center gap-2 text-xs text-gray-300">
            <span
              className={`h-2 w-2 rounded-full ${
                error
                  ? "bg-red-400"
                  : isLive
                    ? "animate-pulse bg-green-400"
                    : "bg-[#C9A227]"
              }`}
            />

            {error
              ? "Scanner stopped"
              : processing
                ? "Verifying"
                : starting
                  ? "Starting"
                  : "Camera live"}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
          aria-label="Close scanner"
        >
          <X size={18} />
        </button>
      </div>

      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-black">
        <div
          id={scannerId}
          className="w-full [&_#qr-shaded-region]:!hidden"
        />

        {isLive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative aspect-square w-[250px] max-w-full rounded-2xl shadow-[0_0_0_999px_rgba(0,0,0,0.55)]">
              <span className="absolute left-0 top-0 h-10 w-10 rounded-tl-2xl border-l-4 border-t-4 border-[#C9A227]" />

              <span className="absolute right-0 top-0 h-10 w-10 rounded-tr-2xl border-r-4 border-t-4 border-[#C9A227]" />

              <span className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-2xl border-b-4 border-l-4 border-[#C9A227]" />

              <span className="absolute bottom-0 right-0 h-10 w-10 rounded-br-2xl border-b-4 border-r-4 border-[#C9A227]" />

              <span className="absolute left-3 right-3 h-0.5 rounded-full bg-[#C9A227] shadow-[0_0_12px_2px_#C9A227] motion-safe:animate-[qr-scan-line_2.4s_ease-in-out_infinite]" />
            </div>
          </div>
        )}

        {starting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-950 text-white">
            <Loader2 className="h-9 w-9 animate-spin text-[#C9A227]" />
            <p className="text-sm">Starting camera...</p>
          </div>
        )}

        {processing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 text-white">
            <Loader2 className="h-9 w-9 animate-spin text-[#C9A227]" />
            <p className="text-sm font-medium">
              Verifying passenger...
            </p>
          </div>
        )}
      </div>

      <div className="px-4 py-3 sm:px-5">
        {error ? (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        ) : (
          <p className="text-center text-sm text-gray-200">
            Place the ticket QR inside the frame
          </p>
        )}

        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-gray-400">
          <Camera size={14} />
          <span>
            Allow camera access to scan passenger tickets.
          </span>
        </div>
      </div>
    </div>
  );
};

export default StaffQrScanner;

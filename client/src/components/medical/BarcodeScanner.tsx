/**
 * Barcode Scanner Component
 * Medical-grade barcode scanner with GS1, NDC, and UDI support
 * Separation of concerns: Pure UI component, scanning logic in hook
 */

"use client";

import { useRef } from "react";
import { Camera, X, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBarcodeScanner } from "@/hooks/useBarcodeScanner";
import type { BarcodeData } from "@/features/items/types/medical";

export interface BarcodeScannerProps {
  onScan: (data: BarcodeData) => void;
  onError?: (error: Error) => void;
  disabled?: boolean;
  className?: string;
  continuous?: boolean; // Keep scanning after successful scan
  supportedFormats?: BarcodeData["type"][];
}

/**
 * BarcodeScanner component
 * Supports Code 128, QR Code, Data Matrix, GS1, NDC, and UDI
 */
export default function BarcodeScanner({
  onScan,
  onError,
  disabled = false,
  className,
  continuous = false,
  supportedFormats = ["CODE_128", "QR_CODE", "DATA_MATRIX", "GS1", "NDC", "UDI"],
}: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const { isScanning, error, lastScan, startScanning, stopScanning, reset } =
    useBarcodeScanner({
      onScan,
      onError,
      continuous,
      videoRef,
    });

  const handleStartScanning = () => {
    if (disabled) return;
    // startScanning will use videoRef.current from the hook if not provided.
    // We keep the call tolerant so we can surface a proper error if the
    // video element or camera is not available.
    startScanning(videoRef.current || undefined);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Trigger button inside the form flow */}
      {!isScanning && (
        <button
          type="button"
          onClick={handleStartScanning}
          disabled={disabled}
          className={cn(
            "flex items-center justify-center gap-2 w-full p-4 rounded-lg border-2 border-dashed",
            "bg-muted/50 hover:bg-muted transition-colors",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <Camera className="h-5 w-5" />
          <span className="text-sm font-medium">Start Barcode Scanner</span>
        </button>
      )}

      {/* Fullscreen overlay scanner for mobile/desktop */}
      <div
        className={cn(
          "fixed inset-0 z-50 flex items-center justify-center bg-black/90 px-4",
          !isScanning && "hidden"
        )}
      >
        <div className="relative w-full max-w-md">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded-lg border border-border bg-black max-h-[80vh]"
            // Mobile optimization: use back camera when available
          />
          <button
            type="button"
            onClick={stopScanning}
            className="absolute top-2 right-2 p-2 rounded-full bg-error text-white hover:bg-error/90 shadow-lg z-10"
            aria-label="Stop scanning"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="border-2 border-primary rounded-lg w-64 h-64 shadow-lg" />
            <div className="absolute top-4 left-1/2 -translate-x-1/2 text-sm font-medium text-white bg-black/50 px-3 py-1 rounded">
              Position barcode in frame
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error/10 border border-error/20">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-error shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-error">Scan Error</p>
              <p className="text-xs text-muted-foreground mt-1">{error.message}</p>
            </div>
            <button
              type="button"
              onClick={reset}
              className="text-xs text-error hover:underline"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {lastScan && (
        <div className="p-3 rounded-lg bg-success/10 border border-success/20">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-success">Barcode Scanned</p>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p>
                  <span className="font-medium">Type:</span> {lastScan.type}
                </p>
                <p>
                  <span className="font-medium">Raw:</span> {lastScan.raw}
                </p>
                {lastScan.gtin && (
                  <p>
                    <span className="font-medium">GTIN:</span> {lastScan.gtin}
                  </p>
                )}
                {lastScan.ndc && (
                  <p>
                    <span className="font-medium">NDC:</span> {lastScan.ndc}
                  </p>
                )}
                {lastScan.udi && (
                  <p>
                    <span className="font-medium">UDI:</span> {lastScan.udi}
                  </p>
                )}
                {lastScan.lotNumber && (
                  <p>
                    <span className="font-medium">Lot:</span> {lastScan.lotNumber}
                  </p>
                )}
                {lastScan.serialNumber && (
                  <p>
                    <span className="font-medium">Serial:</span> {lastScan.serialNumber}
                  </p>
                )}
                {lastScan.expiryDate && (
                  <p>
                    <span className="font-medium">Expiry:</span> {lastScan.expiryDate}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-medium">Supported Formats:</p>
        <ul className="list-disc list-inside space-y-0.5">
          {supportedFormats.map((format) => (
            <li key={format}>{format.replace("_", " ")}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

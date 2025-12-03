/**
 * useBarcodeScanner Hook
 * Business logic for barcode scanning
 * Separation of concerns: Scanning logic, camera management
 */

import { useState, useRef, useCallback, useEffect } from "react";
import type { RefObject, MutableRefObject } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { parseBarcode } from "@/lib/barcode/parsers";
import type { BarcodeData } from "@/features/items/types/medical";

export interface UseBarcodeScannerOptions {
  onScan?: (data: BarcodeData) => void;
  onError?: (error: Error) => void;
  continuous?: boolean; // Keep scanning after successful scan
  formats?: string[]; // Barcode formats to scan
  videoRef?: RefObject<HTMLVideoElement | null> | MutableRefObject<HTMLVideoElement | null>; // Video element reference
}

export interface UseBarcodeScannerReturn {
  isScanning: boolean;
  error: Error | null;
  lastScan: BarcodeData | null;
  startScanning: (videoElement?: HTMLVideoElement) => Promise<void>;
  stopScanning: () => void;
  reset: () => void;
}

/**
 * Custom hook for barcode scanning
 */
export function useBarcodeScanner(
  options: UseBarcodeScannerOptions = {}
): UseBarcodeScannerReturn {
  const { onScan, onError, continuous = false, formats, videoRef } = options;

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastScan, setLastScan] = useState<BarcodeData | null>(null);

  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningIntervalRef = useRef<number | null>(null);

  const stopScanning = useCallback(() => {
    if (readerRef.current) {
      // BrowserMultiFormatReader doesn't have reset(), just set to null
      readerRef.current = null;
    }

    if (streamRef.current) {
      // Some environments may not return a real MediaStream instance.
      // Be defensive and check that getTracks exists before calling it.
      const stream: any = streamRef.current;
      if (stream && typeof stream.getTracks === "function") {
        stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      }
      streamRef.current = null;
    }

    if (scanningIntervalRef.current) {
      clearInterval(scanningIntervalRef.current);
      scanningIntervalRef.current = null;
    }

    setIsScanning(false);
  }, []);

  const handleScan = useCallback(
    (result: string) => {
      try {
        const parsed = parseBarcode(result);
        setLastScan(parsed);
        onScan?.(parsed);

        if (!continuous) {
          stopScanning();
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Failed to parse barcode");
        setError(error);
        onError?.(error);
      }
    },
    [onScan, onError, continuous, stopScanning]
  );

  const startScanning = useCallback(
    async (videoElement?: HTMLVideoElement) => {
      try {
        setError(null);

        // Initialize reader
        const reader = new BrowserMultiFormatReader();
        readerRef.current = reader;

        // Get video element from parameter or ref
        const video = videoElement || videoRef?.current;
        if (!video) {
          throw new Error("Video element not available");
        }

        // Get available video input devices (static method)
        const videoInputDevices = await BrowserMultiFormatReader.listVideoInputDevices();

        // Prefer back camera on mobile devices when we have devices listed.
        const backCamera = videoInputDevices.find((device) => {
          const label = (device.label || "").toLowerCase();
          return (
            label.includes("back") ||
            label.includes("rear") ||
            label.includes("environment")
          );
        });

        const selectedDeviceId =
          backCamera?.deviceId || videoInputDevices[0]?.deviceId;

        // If we don't see any devices yet (common before user grants permission
        // on some browsers), let the library pick the default camera by passing
        // undefined. That will trigger a permission prompt instead of failing
        // with a "No camera device found" error.
        const effectiveDeviceId =
          selectedDeviceId && selectedDeviceId.length > 0
            ? selectedDeviceId
            : undefined;

        const stream = await reader.decodeFromVideoDevice(
          effectiveDeviceId,
          video,
          (result, error) => {
            if (result) {
              handleScan(result.getText());
            }
            if (error) {
              const message = error.message || "";
              // Expected "no code found" errors are normal while scanning.
              // ZXing may raise NotFoundException or similar messages on
              // frames without a readable barcode – we silently ignore those.
              const isNoCodeError =
                error.name === "NotFoundException" ||
                message.includes("No MultiFormat Readers were able to detect the code");

              if (isNoCodeError) {
                return;
              }

              const scanError = new Error(`Scan error: ${message}`);
              setError(scanError);
              onError?.(scanError);
            }
          }
        );

        streamRef.current = stream as any;
        setIsScanning(true);
      } catch (err) {
        const scanError = err instanceof Error ? err : new Error("Failed to start scanner");
        setError(scanError);
        setIsScanning(false);
        onError?.(scanError);
      }
    },
    [handleScan, onError, videoRef]
  );

  const reset = useCallback(() => {
    stopScanning();
    setError(null);
    setLastScan(null);
  }, [stopScanning]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, [stopScanning]);

  return {
    isScanning,
    error,
    lastScan,
    startScanning,
    stopScanning,
    reset,
  };
}


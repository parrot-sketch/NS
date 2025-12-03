/**
 * Location Transfer Detail Component
 * View and manage transfer workflow
 */

"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  CheckCircle,
  XCircle,
  Package,
  Truck,
  MapPin,
  Calendar,
  User,
  AlertCircle,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTransfer,
  useApproveTransfer,
  useRejectTransfer,
  useShipTransfer,
  useReceiveTransfer,
} from "../hooks/useTransfers";
import Button from "@/components/ui/Button";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import type { TransferStatus } from "@/services/locationTransferService";

const statusConfig: Record<TransferStatus, { label: string; className: string; icon: any }> = {
  PENDING: {
    label: "Pending",
    className: "bg-warning/10 text-warning border-warning/20",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    className: "bg-primary/10 text-primary border-primary/20",
    icon: CheckCircle,
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive border-destructive/20",
    icon: XCircle,
  },
  SHIPPED: {
    label: "Shipped",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    icon: Truck,
  },
  IN_TRANSIT: {
    label: "In Transit",
    className: "bg-orange-500/10 text-orange-600 border-orange-500/20",
    icon: Truck,
  },
  RECEIVED: {
    label: "Received",
    className: "bg-success/10 text-success border-success/20",
    icon: CheckCircle,
  },
  PARTIAL: {
    label: "Partial",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: AlertCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-border",
    icon: XCircle,
  },
};

interface TransferDetailProps {
  transferId: string;
}

export default function TransferDetail({ transferId }: TransferDetailProps) {
  const router = useRouter();
  const { data: transfer, isLoading, error } = useTransfer(transferId);

  const [approvalNotes, setApprovalNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [shipNotes, setShipNotes] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [estimatedArrival, setEstimatedArrival] = useState("");
  const [receiveNotes, setReceiveNotes] = useState("");
  const [receivedQuantities, setReceivedQuantities] = useState<Record<string, number>>({});
  
  // Dialog states
  const [showShipDialog, setShowShipDialog] = useState(false);
  const [showReceiveDialog, setShowReceiveDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const approveTransfer = useApproveTransfer();
  const rejectTransfer = useRejectTransfer();
  const shipTransfer = useShipTransfer();
  const receiveTransfer = useReceiveTransfer();

  const statusInfo = useMemo(() => {
    if (!transfer) return null;
    return statusConfig[transfer.status] || statusConfig.PENDING;
  }, [transfer]);

  // Initialize received quantities with requested quantities
  useMemo(() => {
    if (transfer && transfer.items) {
      const initial: Record<string, number> = {};
      transfer.items.forEach((item) => {
        initial[item.id] = item.quantity; // Default to full quantity
      });
      setReceivedQuantities(initial);
    }
    // Pre-fill tracking info if already set
    if (transfer?.trackingNumber) {
      setTrackingNumber(transfer.trackingNumber);
    }
    if (transfer?.carrier) {
      setCarrier(transfer.carrier);
    }
    if (transfer?.estimatedArrival) {
      const date = new Date(transfer.estimatedArrival);
      setEstimatedArrival(date.toISOString().slice(0, 16)); // Format for datetime-local input
    }
  }, [transfer]);

  const handleApprove = async () => {
    if (!transfer) return;
    try {
      await approveTransfer.mutateAsync({
        id: transfer.id,
        data: { approvalNotes: approvalNotes || undefined },
      });
      setApprovalNotes("");
    } catch (error) {
      console.error("Failed to approve transfer:", error);
      alert("Failed to approve transfer. Please try again.");
    }
  };

  const handleReject = async () => {
    if (!transfer) return;
    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejection.");
      return;
    }
    try {
      await rejectTransfer.mutateAsync({
        id: transfer.id,
        data: { rejectedReason: rejectionReason },
      });
      setRejectionReason("");
    } catch (error) {
      console.error("Failed to reject transfer:", error);
      alert("Failed to reject transfer. Please try again.");
    }
  };

  const handleShip = async () => {
    if (!transfer) return;
    try {
      const shipData: any = {};
      
      // Only include fields that have values
      if (trackingNumber?.trim()) {
        shipData.trackingNumber = trackingNumber.trim();
      }
      if (carrier?.trim()) {
        shipData.carrier = carrier.trim();
      }
      if (estimatedArrival) {
        // Convert datetime-local to ISO string
        // datetime-local format: "YYYY-MM-DDTHH:mm"
        const date = new Date(estimatedArrival);
        if (!isNaN(date.getTime())) {
          shipData.estimatedArrival = date.toISOString();
        }
      }
      // shippedDate is optional - backend will use current date if not provided
      // shipData.shippedDate = new Date().toISOString();
      
      await shipTransfer.mutateAsync({
        id: transfer.id,
        data: shipData,
      });
      setShipNotes("");
      setTrackingNumber("");
      setCarrier("");
      setEstimatedArrival("");
      setShowShipDialog(false);
    } catch (error: any) {
      console.error("Failed to ship transfer:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to ship transfer. Please try again.";
      alert(errorMessage);
    }
  };

  const handleReceive = async () => {
    if (!transfer) return;
    try {
      await receiveTransfer.mutateAsync({
        id: transfer.id,
        data: {
          receivedDate: new Date().toISOString(),
          receivedNotes: receiveNotes || undefined,
          items: transfer.items.map((item) => ({
            transferItemId: item.id,
            receivedQuantity: receivedQuantities[item.id] || item.quantity,
          })),
        },
      });
      setReceiveNotes("");
      setShowReceiveDialog(false);
    } catch (error: any) {
      console.error("Failed to receive transfer:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to receive transfer. Please try again.";
      alert(errorMessage);
    }
  };

  const handleCancel = async () => {
    if (!transfer) return;
    try {
      // Cancel logic would go here if we add cancel functionality to detail page
      setShowCancelDialog(false);
    } catch (error: any) {
      console.error("Failed to cancel transfer:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to cancel transfer. Please try again.";
      alert(errorMessage);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-12 bg-muted animate-pulse rounded-lg" />
        <div className="h-64 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  if (error || !transfer) {
    return (
      <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
        {error instanceof Error ? error.message : "Failed to load transfer"}
      </div>
    );
  }

  const StatusIcon = statusInfo?.icon || Clock;
  const canApprove = transfer.status === "PENDING" && transfer.requiresApproval;
  const canReject = transfer.status === "PENDING" && transfer.requiresApproval;
  const canShip = transfer.status === "APPROVED" || (transfer.status === "PENDING" && !transfer.requiresApproval);
  const canReceive = transfer.status === "SHIPPED" || transfer.status === "IN_TRANSIT";

  return (
    <div className="space-y-6">
      {/* Header with Status */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{transfer.transferNumber}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Created {new Date(transfer.requestedDate).toLocaleString()}
          </p>
        </div>
        {statusInfo && (
          <div className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2",
            statusInfo.className
          )}>
            <StatusIcon className="h-4 w-4" />
            <span className="font-medium">{statusInfo.label}</span>
          </div>
        )}
      </div>

      {/* Locations */}
      <FormSection title="Locations">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>Source</span>
            </div>
            <p className="text-lg font-semibold text-foreground">{transfer.sourceLocationName}</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ArrowRightLeft className="h-4 w-4" />
              <span>Destination</span>
            </div>
            <p className="text-lg font-semibold text-foreground">{transfer.destinationLocationName}</p>
          </div>
        </div>
      </FormSection>

      {/* Transfer Items */}
      <FormSection title="Transfer Items">
        <div className="space-y-4">
          {transfer.items.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold text-foreground">{item.productName}</span>
                    <span className="text-xs text-muted-foreground">({item.productSku})</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Quantity:</span>
                      <span className="ml-2 font-medium">{item.quantity}</span>
                    </div>
                    {item.receivedQuantity > 0 && (
                      <div>
                        <span className="text-muted-foreground">Received:</span>
                        <span className="ml-2 font-medium">{item.receivedQuantity}</span>
                      </div>
                    )}
                    {item.unitCost && (
                      <div>
                        <span className="text-muted-foreground">Cost:</span>
                        <span className="ml-2 font-medium">${item.unitCost.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  {item.notes && (
                    <p className="mt-2 text-xs text-muted-foreground">{item.notes}</p>
                  )}
                  {item.lotItems && item.lotItems.length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      <span className="font-medium">Lots:</span>{" "}
                      {item.lotItems.map((lot, idx) => (
                        <span key={lot.id}>
                          {lot.lotNumber} ({lot.quantity})
                          {idx < item.lotItems.length - 1 ? ", " : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {canReceive && (
                  <div className="ml-4">
                    <FormField label="Received Qty">
                      <input
                        type="number"
                        min="0"
                        max={item.quantity}
                        value={receivedQuantities[item.id] || item.quantity}
                        onChange={(e) =>
                          setReceivedQuantities((prev) => ({
                            ...prev,
                            [item.id]: parseInt(e.target.value) || 0,
                          }))
                        }
                        className="w-24 rounded-lg border border-border bg-background px-2 py-1 text-sm"
                      />
                    </FormField>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </FormSection>

      {/* Workflow Information */}
      <FormSection title="Workflow Information">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Requested By</p>
                <p className="font-medium">{transfer.requestedByName}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(transfer.requestedDate).toLocaleString()}
                </p>
              </div>
            </div>

            {transfer.requestReason && (
              <div>
                <p className="text-xs text-muted-foreground">Reason</p>
                <p className="font-medium">{transfer.requestReason}</p>
              </div>
            )}
          </div>

          {transfer.requiresApproval && (
            <>
              {transfer.approvedDate && (
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <div>
                    <p className="text-xs text-muted-foreground">Approved By</p>
                    <p className="font-medium">{transfer.approvedByName}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(transfer.approvedDate).toLocaleString()}
                    </p>
                  </div>
                </div>
              )}
              {transfer.rejectedReason && (
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-destructive" />
                  <div>
                    <p className="text-xs text-muted-foreground">Rejected</p>
                    <p className="font-medium text-destructive">{transfer.rejectedReason}</p>
                  </div>
                </div>
              )}
            </>
          )}

          {transfer.shippedDate && (
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Shipped By</p>
                <p className="font-medium">{transfer.shippedByName}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(transfer.shippedDate).toLocaleString()}
                </p>
              </div>
            </div>
          )}

          {transfer.receivedDate && (
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <div>
                <p className="text-xs text-muted-foreground">Received By</p>
                <p className="font-medium">{transfer.receivedByName}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(transfer.receivedDate).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </FormSection>

      {/* Tracking Information */}
      {(transfer.trackingNumber || transfer.carrier || transfer.estimatedArrival) && (
        <FormSection title="Tracking Information">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {transfer.trackingNumber && (
              <div>
                <p className="text-xs text-muted-foreground">Tracking Number</p>
                <p className="font-medium">{transfer.trackingNumber}</p>
              </div>
            )}
            {transfer.carrier && (
              <div>
                <p className="text-xs text-muted-foreground">Carrier</p>
                <p className="font-medium">{transfer.carrier}</p>
              </div>
            )}
            {transfer.estimatedArrival && (
              <div>
                <p className="text-xs text-muted-foreground">Estimated Arrival</p>
                <p className="font-medium">
                  {new Date(transfer.estimatedArrival).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </FormSection>
      )}

      {/* Notes */}
      {(transfer.requestNotes || transfer.receivedNotes || transfer.internalNotes) && (
        <FormSection title="Notes">
          {transfer.requestNotes && (
            <div className="mb-4">
              <p className="text-xs text-muted-foreground mb-1">Request Notes</p>
              <p className="text-sm">{transfer.requestNotes}</p>
            </div>
          )}
          {transfer.receivedNotes && (
            <div className="mb-4">
              <p className="text-xs text-muted-foreground mb-1">Receive Notes</p>
              <p className="text-sm">{transfer.receivedNotes}</p>
            </div>
          )}
          {transfer.internalNotes && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">Internal Notes</p>
              <p className="text-sm">{transfer.internalNotes}</p>
            </div>
          )}
        </FormSection>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-border">
        {canApprove && (
          <div className="flex-1 min-w-[300px] space-y-2">
            <FormField label="Approval Notes">
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Optional approval notes..."
                rows={2}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </FormField>
            <Button
              onClick={handleApprove}
              disabled={approveTransfer.isPending}
              variant="default"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              {approveTransfer.isPending ? "Approving..." : "Approve Transfer"}
            </Button>
          </div>
        )}

        {canReject && (
          <div className="flex-1 min-w-[300px] space-y-2">
            <FormField label="Rejection Reason" required>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection..."
                rows={2}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </FormField>
            <Button
              onClick={handleReject}
              disabled={rejectTransfer.isPending || !rejectionReason.trim()}
              variant="destructive"
            >
              <XCircle className="h-4 w-4 mr-2" />
              {rejectTransfer.isPending ? "Rejecting..." : "Reject Transfer"}
            </Button>
          </div>
        )}

        {canShip && (
          <div className="flex-1 min-w-[300px] space-y-2">
            <Button
              onClick={() => setShowShipDialog(true)}
              disabled={shipTransfer.isPending}
              variant="default"
              className="w-full"
            >
              <Truck className="h-4 w-4 mr-2" />
              Ship Transfer
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Click to add tracking information and confirm shipment
            </p>
          </div>
        )}

        {canReceive && (
          <div className="flex-1 min-w-[300px] space-y-2">
            <FormField label="Receive Notes">
              <textarea
                value={receiveNotes}
                onChange={(e) => setReceiveNotes(e.target.value)}
                placeholder="Optional receiving notes..."
                rows={2}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </FormField>
            <Button
              onClick={() => setShowReceiveDialog(true)}
              disabled={receiveTransfer.isPending}
              variant="default"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Receive Transfer
            </Button>
          </div>
        )}

        <Button
          variant="outline"
          onClick={() => router.push("/inventory/transfers")}
        >
          Back to List
        </Button>
      </div>

      {/* Ship Confirmation Dialog */}
      <ConfirmDialog
        open={showShipDialog}
        onClose={() => setShowShipDialog(false)}
        onConfirm={handleShip}
        title={`Ship Transfer #${transfer.transferNumber}`}
        description="Stock will be deducted from the source location. Make sure all items are ready for shipment."
        confirmLabel="Ship Transfer"
        cancelLabel="Cancel"
        variant="warning"
        isLoading={shipTransfer.isPending}
      >
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Tracking Number (Optional)">
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="TRACK-12345"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </FormField>
            <FormField label="Carrier (Optional)">
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g., Internal Delivery, FedEx, etc."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </FormField>
          </div>
          <FormField label="Estimated Arrival (Optional)">
            <input
              type="datetime-local"
              value={estimatedArrival}
              onChange={(e) => setEstimatedArrival(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </FormField>
          <FormField label="Ship Notes (Optional)">
            <textarea
              value={shipNotes}
              onChange={(e) => setShipNotes(e.target.value)}
              placeholder="Optional shipping notes..."
              rows={2}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </FormField>
        </div>
      </ConfirmDialog>

      {/* Receive Confirmation Dialog */}
      <ConfirmDialog
        open={showReceiveDialog}
        onClose={() => setShowReceiveDialog(false)}
        onConfirm={handleReceive}
        title={`Receive Transfer #${transfer.transferNumber}`}
        description="Stock will be added to the destination location. Verify quantities before confirming."
        confirmLabel="Receive Transfer"
        cancelLabel="Cancel"
        variant="info"
        isLoading={receiveTransfer.isPending}
      >
        <div className="space-y-4 mt-4">
          <FormField label="Received Notes (Optional)">
            <textarea
              value={receiveNotes}
              onChange={(e) => setReceiveNotes(e.target.value)}
              placeholder="Optional receiving notes..."
              rows={2}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </FormField>
          {transfer.items.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Quantities to Receive:</p>
              {transfer.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.productName}</span>
                  <span className="font-medium">{receivedQuantities[item.id] || item.quantity} / {item.quantity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </ConfirmDialog>
    </div>
  );
}


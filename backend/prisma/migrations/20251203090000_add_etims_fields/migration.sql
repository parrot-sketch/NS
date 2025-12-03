-- AlterTable
ALTER TABLE "invoices" ADD COLUMN "etims_invoice_id" TEXT,
ADD COLUMN "etims_qr_code" TEXT,
ADD COLUMN "etims_status" TEXT,
ADD COLUMN "etims_submitted_at" TIMESTAMP(3),
ADD COLUMN "etims_validated_at" TIMESTAMP(3),
ADD COLUMN "etims_error_message" TEXT,
ADD COLUMN "etims_retry_count" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "invoices_etims_status_idx" ON "invoices"("etims_status");

-- CreateIndex
CREATE INDEX "invoices_etims_invoice_id_idx" ON "invoices"("etims_invoice_id");

-- CreateTable
CREATE TABLE "etims_audit_logs" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "request_payload" JSONB,
    "response" JSONB,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "etims_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "etims_audit_logs_invoice_id_idx" ON "etims_audit_logs"("invoice_id");

-- CreateIndex
CREATE INDEX "etims_audit_logs_created_at_idx" ON "etims_audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "etims_audit_logs" ADD CONSTRAINT "etims_audit_logs_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;


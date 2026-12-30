ALTER TYPE "AppointmentStatus" ADD VALUE 'EXPIRED';

ALTER TABLE "Appointment" ADD COLUMN "holdExpiresAt" TIMESTAMP(3);
UPDATE "Appointment" SET "holdExpiresAt" = "createdAt" + INTERVAL '15 minutes';
ALTER TABLE "Appointment" ALTER COLUMN "holdExpiresAt" SET NOT NULL,
  ALTER COLUMN "holdExpiresAt" SET DEFAULT (CURRENT_TIMESTAMP + INTERVAL '15 minutes');
CREATE INDEX "Appointment_status_holdExpiresAt_idx" ON "Appointment"("status", "holdExpiresAt");

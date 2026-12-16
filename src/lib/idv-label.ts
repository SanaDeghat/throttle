import type { IdvStatus } from "@/lib/db/schema";

export const idvLabels: Record<IdvStatus, string> = {
  verified: "verified",
  over_18: "not eligible",
  pending: "in review",
  needs_submission: "not started",
  rejected: "not approved",
  not_found: "account not found",
};

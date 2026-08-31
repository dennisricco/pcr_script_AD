/**
 * PcrStatusBadge — displays PCR overall status and environment stage badges.
 */

import Badge from "@/components/ui/Badge";
import type { PcrStatus } from "@/types/pcr.types";
import { PCR_ENV_LABELS } from "@/types/pcr.types";

const statusVariant: Record<PcrStatus, "yellow" | "blue" | "green" | "gray"> = {
  draft:       "gray",
  in_progress: "blue",
  completed:   "green",
  on_hold:     "yellow",
};

const statusLabel: Record<PcrStatus, string> = {
  draft:       "Draft",
  in_progress: "In Progress",
  completed:   "Completed",
  on_hold:     "On Hold",
};

export function PcrStatusBadge({ status }: { status: PcrStatus }) {
  return (
    <Badge variant={statusVariant[status]} dot>
      {statusLabel[status]}
    </Badge>
  );
}

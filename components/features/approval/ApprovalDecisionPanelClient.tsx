"use client";

/**
 * Client boundary wrapper for ApprovalDecisionPanel.
 *
 * Wires the `onDecide` callback to the real approval service,
 * handles post-decision navigation, and keeps the parent Server Component clean.
 */

import { useRouter } from "next/navigation";
import { makeDecision } from "@/services/approval.service";
import ApprovalDecisionPanel from "@/components/features/approval/ApprovalDecisionPanel";
import type { ApprovalRequest } from "@/types/approval.types";
import type { SessionUser } from "@/types/auth.types";

interface Props {
  approval: ApprovalRequest;
  user: SessionUser;
}

export default function ApprovalDecisionPanelClient({ approval, user }: Props) {
  const router = useRouter();

  async function handleDecide(decision: "APPROVE" | "REJECT", note: string) {
    await makeDecision({ approvalId: approval.id, decision, note });
    // Refresh the page to show the updated approval state.
    router.refresh();
  }

  return (
    <ApprovalDecisionPanel
      approval={approval}
      currentUser={user}
      onDecide={handleDecide}
    />
  );
}

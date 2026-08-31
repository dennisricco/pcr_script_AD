/**
 * Frontend RBAC permission helpers.
 *
 * These functions are the single source of truth for UI-level access decisions.
 * They mirror the backend's permission model so the UI accurately reflects
 * what actions are allowed — but they are NOT a security boundary. All
 * authorization enforcement happens on the backend. Frontend checks are
 * purely for UX (hiding/disabling controls that the user cannot use).
 *
 * Usage in Server Components:
 *   const session = await getSession();
 *   if (!can.viewAuditLog(session.user)) redirect('/dashboard');
 *
 * Usage in Client Components:
 *   const { user } = useClientSession();
 *   <Button disabled={!can.submitForApproval(user)}>Submit</Button>
 */

import type { SessionUser, UserRole } from "@/types/auth.types";
import { ROLE_WEIGHT } from "@/types/auth.types";

/** Returns true if `user` has at least the required role level. */
function hasMinRole(user: SessionUser, minRole: UserRole): boolean {
  return ROLE_WEIGHT[user.role] >= ROLE_WEIGHT[minRole];
}

export const can = {
  /** Any authenticated user can view the dashboard. */
  viewDashboard: (_user: SessionUser): boolean => true,

  /** OPERATOR+ can view the pipeline / upload page. */
  viewPipeline: (user: SessionUser): boolean =>
    hasMinRole(user, "OPERATOR"),

  /** APPROVER+ can view the approval queue. */
  viewApprovalQueue: (user: SessionUser): boolean =>
    hasMinRole(user, "APPROVER"),

  /** ADMIN only can view the audit log. */
  viewAuditLog: (user: SessionUser): boolean =>
    hasMinRole(user, "ADMIN"),

  /** OPERATOR+ can trigger script preview generation. */
  generateScriptPreview: (user: SessionUser): boolean =>
    hasMinRole(user, "OPERATOR"),

  /**
   * OPERATOR+ can submit a script for approval.
   * The operator must have reviewed the preview first (enforced by workflow state,
   * not just this permission check).
   */
  submitForApproval: (user: SessionUser): boolean =>
    hasMinRole(user, "OPERATOR"),

  /**
   * APPROVER+ can make approval decisions.
   * Additionally, the approver must NOT be the same user who submitted the request.
   * Pass `requestedByUserId` to enforce the self-approval prohibition.
   */
  makeApprovalDecision: (
    user: SessionUser,
    requestedByUserId?: string
  ): boolean => {
    if (!hasMinRole(user, "APPROVER")) return false;
    if (requestedByUserId && user.id === requestedByUserId) return false;
    return true;
  },

  /**
   * Only the user who submitted the request, or an ADMIN, can cancel it.
   */
  cancelApprovalRequest: (
    user: SessionUser,
    requestedByUserId: string
  ): boolean =>
    user.id === requestedByUserId || hasMinRole(user, "ADMIN"),

  /** APPROVER+ can trigger execution (after approval is APPROVED). */
  triggerExecution: (user: SessionUser): boolean =>
    hasMinRole(user, "APPROVER"),

  /** ADMIN only can view full error details and stack traces. */
  viewErrorDetail: (user: SessionUser): boolean =>
    hasMinRole(user, "ADMIN"),

  /** ADMIN only can access user management settings. */
  manageUsers: (user: SessionUser): boolean =>
    hasMinRole(user, "ADMIN"),
};

/**
 * Returns a human-readable label for a role.
 * Used in UI badges and audit displays.
 */
export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    VIEWER:   "Viewer",
    OPERATOR: "Operator",
    APPROVER: "Approver",
    ADMIN:    "Administrator",
  };
  return labels[role];
}

/**
 * Returns the Carbon badge variant appropriate for a given role.
 */
export function getRoleBadgeVariant(
  role: UserRole
): "gray" | "blue" | "yellow" | "red" {
  const variants: Record<UserRole, "gray" | "blue" | "yellow" | "red"> = {
    VIEWER:   "gray",
    OPERATOR: "blue",
    APPROVER: "yellow",
    ADMIN:    "red",
  };
  return variants[role];
}

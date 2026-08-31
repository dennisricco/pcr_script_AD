/**
 * Approval Workflow service.
 *
 * Manages the full lifecycle of ApprovalRequests — from submission by an
 * Operator through the decision made by an Approver. Both roles interact
 * with this service, but the `makeDecision` function is gated by the
 * permissions helper to prevent self-approval.
 */

import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-client";
import type {
  ApprovalRequest,
  ApprovalListResponse,
  ApprovalQuery,
  ApprovalSubmitRequest,
  ApprovalDecisionRequest,
} from "@/types/approval.types";

/**
 * Fetches the paginated approval queue.
 * Approvers see all PENDING requests; operators see only their own submissions.
 * The backend filters results based on the session user's role.
 */
export async function getApprovals(
  query: ApprovalQuery = {}
): Promise<ApprovalListResponse> {
  const params = new URLSearchParams();
  if (query.page !== undefined)   params.set("page",        String(query.page));
  if (query.pageSize !== undefined) params.set("pageSize",   String(query.pageSize));
  if (query.status)               params.set("status",      query.status);
  if (query.requestedBy)          params.set("requestedBy", query.requestedBy);
  if (query.ticketKey)            params.set("ticketKey",   query.ticketKey);
  const qs = params.toString();
  return apiGet<ApprovalListResponse>(`/approvals${qs ? `?${qs}` : ""}`);
}

/**
 * Fetches a single approval request and its linked script preview detail.
 * Used on the `/approvals/[id]` page for both operator and approver views.
 */
export async function getApprovalById(approvalId: string): Promise<ApprovalRequest> {
  return apiGet<ApprovalRequest>(`/approvals/${encodeURIComponent(approvalId)}`);
}

/**
 * Submits a script preview for approval.
 * The operator note is mandatory — it becomes part of the audit trail.
 * Returns the newly created ApprovalRequest.
 */
export async function submitForApproval(
  payload: ApprovalSubmitRequest
): Promise<ApprovalRequest> {
  return apiPost<ApprovalRequest>("/approvals", payload);
}

/**
 * Records an approver's decision (APPROVE or REJECT).
 * The note field is mandatory regardless of decision.
 * The backend enforces that the actor cannot be the same user who submitted.
 */
export async function makeDecision(
  payload: ApprovalDecisionRequest
): Promise<ApprovalRequest> {
  return apiPatch<ApprovalRequest>(
    `/approvals/${encodeURIComponent(payload.approvalId)}/decision`,
    { decision: payload.decision, note: payload.note }
  );
}

/**
 * Cancels a PENDING approval request.
 * Only the original submitter or an ADMIN can cancel.
 */
export async function cancelApproval(approvalId: string): Promise<void> {
  return apiDelete<void>(`/approvals/${encodeURIComponent(approvalId)}`);
}

/** Returns the count of PENDING approvals — used in sidebar badge. */
export async function getPendingCount(): Promise<{ count: number }> {
  return apiGet<{ count: number }>("/approvals/pending-count");
}

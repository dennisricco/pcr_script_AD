/**
 * Audit Trail service.
 *
 * The audit log is append-only and read-only from the frontend's perspective.
 * It provides two views:
 *   1. A global event log with filtering (for ADMIN users on the audit page).
 *   2. A per-ticket pipeline log showing each stage a specific ticket traversed.
 */

import { apiGet } from "@/lib/api-client";
import type {
  AuditEvent,
  AuditListResponse,
  AuditQuery,
  TicketPipelineLog,
} from "@/types/audit.types";

/**
 * Fetches a paginated, filtered list of audit events.
 * Intended for the global audit log page (ADMIN only).
 */
export async function getAuditEvents(
  query: AuditQuery = {}
): Promise<AuditListResponse> {
  const params = new URLSearchParams();
  if (query.page !== undefined)    params.set("page",          String(query.page));
  if (query.pageSize !== undefined) params.set("pageSize",      String(query.pageSize));
  if (query.action)                params.set("action",        query.action);
  if (query.outcome)               params.set("outcome",       query.outcome);
  if (query.actorId)               params.set("actorId",       query.actorId);
  if (query.resourceId)            params.set("resourceId",    query.resourceId);
  if (query.correlationId)         params.set("correlationId", query.correlationId);
  if (query.dateFrom)              params.set("dateFrom",      query.dateFrom);
  if (query.dateTo)                params.set("dateTo",        query.dateTo);
  const qs = params.toString();
  return apiGet<AuditListResponse>(`/audit${qs ? `?${qs}` : ""}`);
}

/**
 * Fetches a single audit event by ID.
 * Used when an admin clicks a specific event for full detail view.
 */
export async function getAuditEventById(id: string): Promise<AuditEvent> {
  return apiGet<AuditEvent>(`/audit/${encodeURIComponent(id)}`);
}

/**
 * Fetches the complete pipeline log for a specific ticket.
 * This is the "query log" — showing every stage the ticket passed through,
 * with timestamps and actor information at each step.
 * Available to OPERATOR+ roles (not just ADMIN).
 */
export async function getTicketPipelineLog(
  ticketKey: string
): Promise<TicketPipelineLog> {
  return apiGet<TicketPipelineLog>(
    `/audit/pipeline/${encodeURIComponent(ticketKey)}`
  );
}

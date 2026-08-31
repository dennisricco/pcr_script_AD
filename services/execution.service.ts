/**
 * Service layer for Execution Log API communication.
 *
 * Execution logs represent records that the backend has successfully written
 * to Oracle DB after completing the full automation pipeline. This service
 * exposes read-only access to those records for the Execution Log Monitor page.
 */

import { apiGet } from "@/lib/api-client";
import type {
  ExecutionLog,
  ExecutionLogListResponse,
  ExecutionLogQuery,
} from "@/types/execution.types";

/**
 * Fetches a paginated, optionally filtered list of execution log records.
 */
export async function getExecutionLogs(
  query: ExecutionLogQuery = {}
): Promise<ExecutionLogListResponse> {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.pageSize !== undefined) params.set("pageSize", String(query.pageSize));
  if (query.result) params.set("result", query.result);
  if (query.ticketKey) params.set("ticketKey", query.ticketKey);
  if (query.dateFrom) params.set("dateFrom", query.dateFrom);
  if (query.dateTo) params.set("dateTo", query.dateTo);

  const qs = params.toString();
  return apiGet<ExecutionLogListResponse>(`/execution${qs ? `?${qs}` : ""}`);
}

/**
 * Fetches a single execution log record by its database ID.
 */
export async function getExecutionLogById(id: number): Promise<ExecutionLog> {
  return apiGet<ExecutionLog>(`/execution/${id}`);
}

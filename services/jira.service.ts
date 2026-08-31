/**
 * Service layer for JIRA ticket API communication.
 *
 * All functions in this module communicate exclusively through the centralized
 * `api-client` helper, ensuring consistent headers and error handling. These
 * functions are designed to be called directly from Server Components (or from
 * client-side hooks when real-time behavior is needed).
 */

import { apiGet } from "@/lib/api-client";
import type {
  JiraTicket,
  JiraTicketListResponse,
  JiraTicketQuery,
} from "@/types/jira.types";

/**
 * Fetches a paginated list of JIRA tickets from the backend.
 * Intended to be called inside a Server Component with `cache: 'no-store'`
 * so the table always reflects the latest state.
 */
export async function getTickets(
  query: JiraTicketQuery = {}
): Promise<JiraTicketListResponse> {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.pageSize !== undefined) params.set("pageSize", String(query.pageSize));
  if (query.status) params.set("status", query.status);
  if (query.priority) params.set("priority", query.priority);
  if (query.search) params.set("search", query.search);

  const qs = params.toString();
  return apiGet<JiraTicketListResponse>(`/tickets${qs ? `?${qs}` : ""}`);
}

/**
 * Fetches the detail of a single JIRA ticket by its issue key.
 */
export async function getTicketByKey(key: string): Promise<JiraTicket> {
  return apiGet<JiraTicket>(`/tickets/${encodeURIComponent(key)}`);
}

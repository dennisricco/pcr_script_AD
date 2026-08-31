/**
 * TypeScript interfaces for the JIRA ticket domain.
 *
 * These types mirror the response shapes from the backend REST API.
 * All field names should match the backend JSON contract exactly so
 * that deserialization is zero-config and type-safe.
 */

/** Priority levels as defined in JIRA. */
export type JiraPriority = "Highest" | "High" | "Medium" | "Low" | "Lowest";

/** Possible lifecycle statuses of a JIRA issue. */
export type JiraStatus =
  | "To Do"
  | "In Progress"
  | "In Review"
  | "Done"
  | "Cancelled";

/** A minimal JIRA user/assignee shape. */
export interface JiraUser {
  accountId: string;
  displayName: string;
  avatarUrl?: string;
}

/** A single JIRA ticket as returned by `GET /api/tickets`. */
export interface JiraTicket {
  id: string;
  key: string; // e.g., "MAV-12345"
  summary: string;
  description?: string;
  status: JiraStatus;
  priority: JiraPriority;
  assignee?: JiraUser;
  reporter?: JiraUser;
  createdAt: string;  // ISO 8601
  updatedAt: string;  // ISO 8601
  dueDate?: string;   // ISO 8601
  labels?: string[];
  /** Whether this ticket has been exported to the XLSX/Apps Script pipeline. */
  isExported: boolean;
}

/** Paginated wrapper returned by the list endpoint. */
export interface JiraTicketListResponse {
  data: JiraTicket[];
  total: number;
  page: number;
  pageSize: number;
}

/** Query parameters accepted by `GET /api/tickets`. */
export interface JiraTicketQuery {
  page?: number;
  pageSize?: number;
  status?: JiraStatus;
  priority?: JiraPriority;
  search?: string;
}

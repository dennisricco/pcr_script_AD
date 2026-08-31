/**
 * JIRA Issue types — mapped specifically from the AD JIRA API response.
 *
 * Only fields that are actually useful for PCR management are typed here.
 * All irrelevant customfields and null fields are omitted.
 */

/** Minimal JIRA user shape — only what we display in the UI. */
export interface JiraUser {
  name: string;              // username e.g. "goldy.widiyanto"
  displayName: string;       // e.g. "Goldy Widiyanto"
  emailAddress: string;
  avatarUrls: {
    "48x48": string;
  };
}

/** JIRA issue status. */
export interface JiraIssueStatus {
  id: string;
  name: string;              // e.g. "New", "Under Review", "Done"
  statusCategory: {
    name: string;            // e.g. "To Do", "In Progress", "Done"
    colorName: string;
  };
}

/** JIRA priority. */
export interface JiraIssuePriority {
  id: string;
  name: string;              // "Highest" | "High" | "Medium" | "Low" | "Lowest"
}

/** JIRA issue type. */
export interface JiraIssueType {
  id: string;
  name: string;              // "PCR" for Parameter Change Requests
}

/** Minimal linked issue shape. */
export interface JiraLinkedIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status: JiraIssueStatus;
    issuetype: JiraIssueType;
  };
}

export interface JiraIssueLink {
  id: string;
  type: { name: string; inward: string; outward: string };
  outwardIssue?: JiraLinkedIssue;
  inwardIssue?: JiraLinkedIssue;
}

/**
 * A file attachment from JIRA (fields.attachment[]).
 * Downloading the `content` URL requires Authorization: Bearer <token> — BE does this.
 * FE only stores the metadata so BE knows what to fetch at execution time.
 */
export interface JiraAttachment {
  id:        string;         // e.g. "248130"
  filename:  string;         // e.g. "wondrx.png"
  mimeType:  string;         // e.g. "image/png"
  sizeBytes: number;         // raw bytes
  content:   string;         // https://jira.../secure/attachment/{id}/{filename}
  thumbnail?: string;        // thumbnail URL (images only)
  createdAt: string;         // ISO 8601
  author:    string;         // displayName of uploader
}

/**
 * Raw JIRA attachment as returned by the API (before mapping).
 * Used only in JiraIssueRaw.fields.attachment — not exposed to app code.
 */
interface JiraAttachmentRaw {
  id:        string;
  filename:  string;
  mimeType:  string;
  size:      number;
  content:   string;
  thumbnail?: string;
  created:   string;
  author:    { displayName: string; [key: string]: unknown };
}

/**
 * The full JIRA issue as returned by AD JIRA REST API v2.
 * Only fields we actually use are typed — the rest are unknown.
 */
export interface JiraIssueRaw {
  id: string;
  key: string;               // e.g. "MAV-137687"
  self: string;              // API URL
  fields: {
    summary: string;
    description: string | null;
    status: JiraIssueStatus;
    priority: JiraIssuePriority;
    issuetype: JiraIssueType;
    assignee: JiraUser | null;
    reporter: JiraUser | null;
    creator: JiraUser | null;
    labels: string[];
    issuelinks: JiraIssueLink[];
    attachment: JiraAttachmentRaw[] | null;
    created: string;
    updated: string;
    duedate: string | null;
    project: {
      key: string;
      name: string;
    };
    // Remaining fields we don't use
    [key: string]: unknown;
  };
}

/**
 * JIRA search result wrapper (GET /rest/api/2/search).
 */
export interface JiraSearchResult {
  total: number;
  startAt: number;
  maxResults: number;
  issues: JiraIssueRaw[];
}

/** A single SQL block extracted from a Jira description. */
export interface ExtractedSqlQuery {
  order: number;
  contextLabel: string;
  sqlContent: string;
  /**
   * True when the SQL contains EMPTY_BLOB() — signals this query needs
   * a file attachment to complete. BE will follow up with LOB write.
   */
  requiresBlob: boolean;
  /**
   * True when the {code} block appears to contain more than one SQL statement
   * (detected by multiple semicolons at end of lines).
   *
   * This is a format warning — the block SHOULD be split into separate {code} blocks,
   * one per statement. Shown as a warning in AddPcrForm so user can inform the ticket author.
   */
  hasMultipleStatements: boolean;
  /**
   * Matched JIRA attachments that are likely candidates for this query.
   * Auto-matched by filename referenced in context label or by order.
   */
  suggestedAttachments: JiraAttachment[];
}

/**
 * Structured metadata parsed from JIRA labels.
 * Defined here (not in mapper) to avoid circular imports.
 *
 * Example labels input:  ["Lifestyle", "PCR", "PCR_PREPROD", "PCR_PROD", "R5.3"]
 * Example output:
 *   { releaseTag: "R5.3", features: ["Lifestyle"], environmentHints: { PRE_PROD: true, PROD: true }, isPcrConfirmed: true }
 */
export interface ParsedLabels {
  releaseTag: string | null;
  features: string[];
  environmentHints: Partial<Record<"TEST_1" | "TEST_2" | "TEST_3" | "PRE_PROD" | "PROD", boolean>>;
  isPcrConfirmed: boolean;
  raw: string[];
}

/**
 * Clean JIRA issue mapped for PCR use — output of mapJiraIssueToPcr().
 */
export interface JiraIssueMapped {
  id: string;
  key: string;
  summary: string;
  description: string;
  status: string;
  priority: string;
  issuetype: string;
  assignee: string | null;
  reporter: string | null;
  labels: string[];
  /**
   * Structured label metadata — parsed from raw labels.
   * Contains releaseTag, features, environmentHints without any text search.
   */
  parsedLabels?: ParsedLabels;
  linkedIssues: { key: string; summary: string; type: string }[];
  /**
   * File attachments from JIRA (fields.attachment[]).
   * FE shows these as reference. BE downloads them at execution time using
   * a service-level JIRA Bearer token — never exposed to the browser.
   */
  attachments: JiraAttachment[];
  project: string;
  createdAt: string;
  updatedAt: string;
  jiraUrl: string;
  extractedSqlQueries: ExtractedSqlQuery[];
}

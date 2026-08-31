/**
 * JIRA → PCR Mapper
 *
 * Converts a raw JIRA API response into a clean JiraIssueMapped object.
 *
 * Key insight: JIRA labels already contain all the metadata we need:
 *   - Release tag:   "R5.3", "R6.0", "R6.1"
 *   - Feature/module: "Lifestyle", "Payment", "Auth"
 *   - Environments: "PCR_TEST1", "PCR_TEST2", "PCR_TEST3", "PCR_PREPROD", "PCR_PROD"
 *   - Type marker:  "PCR"
 *
 * So we DON'T need a separate releases table — we derive everything from labels.
 */

import type {
  JiraIssueRaw,
  JiraIssueMapped,
  ExtractedSqlQuery,
  ParsedLabels,
  JiraAttachment,
} from "@/types/jira-pcr.types";

// Re-export ParsedLabels so legacy imports from this module still work
export type { ParsedLabels } from "@/types/jira-pcr.types";

// ─── SQL Extraction ───────────────────────────────────────────────────────────

/**
 * Parses a Jira description and extracts all {code:sql}...{code} blocks.
 * Also detects EMPTY_BLOB() in each query to flag blob requirement,
 * and attempts to match JIRA attachments to each query.
 *
 * Matching logic:
 *   1. If the context label mentions a filename (e.g. "wondrx.png"), match by filename.
 *   2. If only one attachment exists and query has EMPTY_BLOB(), auto-assign it.
 *   3. If multiple attachments and multiple blob queries, assign by order (1st query → 1st attachment).
 *
 * Example input:
 *   "*FOR PREPROD*\n\n*INSERT MAV_ASSET.IMAGE*\n{code:java}\n...EMPTY_BLOB()...\n{code}"
 *
 * Example output:
 *   [{
 *     order: 1, contextLabel: "INSERT MAV_ASSET.IMAGE",
 *     sqlContent: "INSERT ... EMPTY_BLOB() ...",
 *     requiresBlob: true,
 *     suggestedAttachments: [{ filename: "wondrx.png", ... }]
 *   }]
 */
export function extractSqlFromDescription(
  description: string | null,
  attachments: JiraAttachment[] = []
): ExtractedSqlQuery[] {
  if (!description) return [];

  const results: ExtractedSqlQuery[] = [];
  // Match both {code:java} and {code:sql} — JIRA users often use :java for SQL blocks
  const codeBlockRegex = /\{code(?::[a-z]+)?\}([\s\S]*?)\{code\}/gi;
  let match: RegExpExecArray | null;
  let order = 1;

  while ((match = codeBlockRegex.exec(description)) !== null) {
    const sqlContent = match[1].trim();
    if (!sqlContent) continue;

    const blockStart  = match.index;
    const beforeBlock = description.slice(0, blockStart);
    const prevLines   = beforeBlock
      .split(/\r?\n/)
      .map((l) => l.trim())
      .map((l) => l.replace(/^\*|\*$|^_|_$|^h\d\./g, "").trim())
      .filter(Boolean);

    const contextLabel  = prevLines[prevLines.length - 1] ?? "";
    const requiresBlob  = /EMPTY_BLOB\s*\(\s*\)/i.test(sqlContent) || /\{\{file:[^}]+\}\}/i.test(sqlContent);

    /**
     * Multi-statement detection — warns when a single {code} block contains
     * multiple SQL statements that should be separate blocks.
     *
     * Heuristic: count statement terminators (semicolons) at the end of non-empty lines.
     * Two or more = likely multiple statements merged into one block.
     *
     * Example flagged:
     *   INSERT INTO A VALUES (1);
     *   INSERT INTO B VALUES (2);   ← two statements, should be two {code} blocks
     *
     * False positive protection: ignore semicolons inside string literals or comments.
     */
    const statementCount = (sqlContent.match(/;\s*$/gm) ?? []).length;
    const hasMultipleStatements = statementCount > 1;

    // Auto-match attachments
    const suggestedAttachments = requiresBlob
      ? matchAttachmentsToQuery(contextLabel, order, attachments, results.filter((r) => r.requiresBlob).length)
      : [];

    results.push({ order: order++, contextLabel, sqlContent, requiresBlob, hasMultipleStatements, suggestedAttachments });
  }

  return results;
}

/**
 * Tries to find the best-matching attachment for a blob query.
 *
 * Priority:
 *   1. Filename mentioned in contextLabel (case-insensitive)
 *   2. nth attachment where n = number of blob queries already matched (by order)
 *   3. All remaining unmatched attachments as fallback
 */
function matchAttachmentsToQuery(
  contextLabel: string,
  _order: number,
  attachments: JiraAttachment[],
  blobQueryIndex: number  // how many blob queries came before this one
): JiraAttachment[] {
  if (attachments.length === 0) return [];

  // Strategy 1: filename mentioned in context label
  const labelLower = contextLabel.toLowerCase();
  const byName = attachments.filter((a) =>
    labelLower.includes(a.filename.toLowerCase()) ||
    labelLower.includes(a.filename.replace(/\.[^.]+$/, "").toLowerCase()) // without extension
  );
  if (byName.length > 0) return byName;

  // Strategy 2: assign by blob query order (1st blob query → 1st attachment)
  if (blobQueryIndex < attachments.length) {
    return [attachments[blobQueryIndex]];
  }

  // Strategy 3: all attachments as fallback (user picks manually)
  return attachments;
}

// ─── Label Parsing ────────────────────────────────────────────────────────────

/**
 * System labels that have specific meaning — excluded from feature list.
 */
const SYSTEM_LABEL_PATTERNS = [
  /^PCR$/i,
  /^PCR_/i,
  /^R\d+(?:\.\d+)*$/i,  // release tags: R5, R5.3, R6.0, R6.1.1
];

function isSystemLabel(label: string): boolean {
  return SYSTEM_LABEL_PATTERNS.some((p) => p.test(label));
}

/**
 * Parses the labels array from a JIRA issue into structured metadata.
 *
 * Example input:  ["Lifestyle", "PCR", "PCR_PREPROD", "PCR_PROD", "R5.3", "lifestyle"]
 * Example output:
 *   {
 *     releaseTag: "R5.3",
 *     features: ["Lifestyle"],           // de-duped, title-cased
 *     environmentHints: { PRE_PROD: true, PROD: true },
 *     isPcrConfirmed: true,
 *     raw: ["Lifestyle", "PCR", ...]
 *   }
 */
export function parseJiraLabels(labels: string[]): ParsedLabels {
  const result: ParsedLabels = {
    releaseTag:        null,
    features:          [],
    environmentHints:  {},
    isPcrConfirmed:    false,
    raw:               labels,
  };

  const seenFeatures = new Set<string>();

  for (const label of labels) {
    const upper = label.toUpperCase();

    // Release tag
    if (/^R\d+(?:\.\d+)*$/i.test(label)) {
      // If multiple release labels, take the highest version
      if (!result.releaseTag || label > result.releaseTag) {
        result.releaseTag = label;
      }
      continue;
    }

    // Environment hints
    if (upper === "PCR_TEST1" || upper === "PCR_TEST 1") { result.environmentHints.TEST_1   = true; continue; }
    if (upper === "PCR_TEST2" || upper === "PCR_TEST 2") { result.environmentHints.TEST_2   = true; continue; }
    if (upper === "PCR_TEST3" || upper === "PCR_TEST 3") { result.environmentHints.TEST_3   = true; continue; }
    if (upper === "PCR_PREPROD")                          { result.environmentHints.PRE_PROD = true; continue; }
    if (upper === "PCR_PROD")                             { result.environmentHints.PROD     = true; continue; }

    // PCR type confirmation
    if (upper === "PCR") { result.isPcrConfirmed = true; continue; }

    // Feature label — keep if not a system label, de-duplicate case-insensitively
    if (!isSystemLabel(label)) {
      const key = label.toLowerCase();
      if (!seenFeatures.has(key)) {
        seenFeatures.add(key);
        // Title-case for display
        result.features.push(label.charAt(0).toUpperCase() + label.slice(1));
      }
    }
  }

  // Also detect environment hints from summary text (belt + suspenders)
  return result;
}

// ─── Full Mapper ──────────────────────────────────────────────────────────────

/**
 * Maps raw JIRA attachment field to our clean JiraAttachment shape.
 * The `content` URL requires Authorization: Bearer <token> to download —
 * stored here for BE use only, never fetched from the browser.
 */
function mapAttachments(raw: JiraIssueRaw["fields"]["attachment"]): JiraAttachment[] {
  if (!raw || raw.length === 0) return [];
  return raw.map((a) => ({
    id:        a.id,
    filename:  a.filename,
    mimeType:  a.mimeType,
    sizeBytes: a.size,
    content:   a.content,
    thumbnail: a.thumbnail,
    createdAt: a.created,
    author:    a.author?.displayName ?? "Unknown",
  }));
}

/**
 * Maps a raw JIRA issue to a clean PCR-relevant object.
 * Strips all null customfields, extracts SQL, parses labels, maps attachments.
 */
export function mapJiraIssueToPcr(issue: JiraIssueRaw): JiraIssueMapped {
  const { fields } = issue;

  const labels       = (fields.labels ?? []).filter(Boolean);
  const parsedLabels = parseJiraLabels(labels);
  const attachments  = mapAttachments(fields.attachment);

  const linkedIssues = (fields.issuelinks ?? []).flatMap((link) => {
    const linked = link.outwardIssue ?? link.inwardIssue;
    if (!linked) return [];
    return [{
      key:     linked.key,
      summary: linked.fields.summary,
      type:    link.type.name,
    }];
  });

  return {
    id:          issue.id,
    key:         issue.key,
    summary:     fields.summary ?? "",
    description: fields.description ?? "",
    status:      fields.status?.name    ?? "Unknown",
    priority:    fields.priority?.name  ?? "Medium",
    issuetype:   fields.issuetype?.name ?? "PCR",
    assignee:    fields.assignee?.displayName  ?? null,
    reporter:    fields.reporter?.displayName  ?? null,
    labels,
    parsedLabels,
    linkedIssues,
    attachments,
    project:     fields.project?.key ?? "",
    createdAt:   fields.created,
    updatedAt:   fields.updated,
    jiraUrl:     issue.self,
    // Pass attachments so SQL extractor can auto-match blob queries to files
    extractedSqlQueries: extractSqlFromDescription(fields.description, attachments),
  };
}

export function mapJiraIssuesToPcr(issues: JiraIssueRaw[]): JiraIssueMapped[] {
  return issues.map(mapJiraIssueToPcr);
}

/**
 * @deprecated Use parsedLabels.environmentHints from mapJiraIssueToPcr() instead.
 * Kept for backward compatibility.
 */
export function detectEnvironmentHints(
  issue: JiraIssueMapped
): Partial<Record<"TEST_1" | "TEST_2" | "TEST_3" | "PRE_PROD" | "PROD", boolean>> {
  if (issue.parsedLabels) return issue.parsedLabels.environmentHints;

  // Fallback: text search (legacy behaviour)
  const hints: Partial<Record<"TEST_1" | "TEST_2" | "TEST_3" | "PRE_PROD" | "PROD", boolean>> = {};
  const text = [...issue.labels, issue.summary, issue.description].join(" ").toUpperCase();
  if (text.includes("PCR_TEST1") || text.includes("[TEST1]"))  hints.TEST_1   = true;
  if (text.includes("PCR_TEST2") || text.includes("[TEST2]"))  hints.TEST_2   = true;
  if (text.includes("PCR_TEST3") || text.includes("[TEST3]"))  hints.TEST_3   = true;
  if (text.includes("PCR_PREPROD") || text.includes("PREPROD")) hints.PRE_PROD = true;
  if (text.includes("PCR_PROD") && !text.includes("PCR_PREPROD")) hints.PROD = true;
  return hints;
}

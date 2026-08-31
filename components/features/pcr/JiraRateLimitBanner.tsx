"use client";

/**
 * JiraRateLimitBanner — shown when JIRA API rate limit is hit.
 *
 * BE returns HTTP 429 with { code: "JIRA_RATE_LIMIT", retryAfter: 45, ... }
 * FE shows countdown and disables search until retryAfter expires.
 *
 * FE also shows cache freshness: "Showing cached results from 2 min ago"
 */

import { useState, useEffect } from "react";
import type { JiraRateLimitError } from "@/types/pcr.types";

export interface JiraSearchCacheInfo {
  cached: boolean;
  cachedAt?: string;
  ttlSeconds?: number;
}

interface JiraRateLimitBannerProps {
  error?: JiraRateLimitError | null;
  cacheInfo?: JiraSearchCacheInfo | null;
  onRetryReady?: () => void;
}

export default function JiraRateLimitBanner({
  error,
  cacheInfo,
  onRetryReady,
}: JiraRateLimitBannerProps) {
  const [remaining, setRemaining] = useState(error?.retryAfter ?? 0);

  useEffect(() => {
    if (!error) return;
    setRemaining(error.retryAfter);
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onRetryReady?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [error, onRetryReady]);

  if (!error && !cacheInfo) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {/* Rate limit warning */}
      {error && remaining > 0 && (
        <div style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          padding: "8px 12px",
          background: "var(--cds-tag-yellow-bg)",
          borderLeft: "3px solid var(--cds-support-warning)",
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
            style={{ width: 13, height: 13, flexShrink: 0, marginTop: 2, color: "var(--cds-support-warning)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          <div>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-support-warning)", margin: 0 }}>
              JIRA API rate limit reached ({error.callsMade}/{error.callsLimit} calls/min)
            </p>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-tag-yellow-text)", margin: "3px 0 0" }}>
              Search available again in{" "}
              <strong style={{ fontSize: 12 }}>{remaining}s</strong>
              {cacheInfo?.cached && " — showing cached results below"}
            </p>
          </div>
        </div>
      )}

      {/* Cache freshness indicator */}
      {cacheInfo?.cached && (
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "4px 10px",
          background: "var(--cds-layer-02)",
          border: "1px solid var(--cds-border-subtle)",
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
            style={{ width: 11, height: 11, color: "var(--cds-text-placeholder)", flexShrink: 0 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
          </svg>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
            Cached results from {formatRelativeTime(cacheInfo.cachedAt!)}
          </span>
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  if (minutes === 0) return `${seconds}s ago`;
  return `${minutes}m ago`;
}

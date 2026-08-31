"use client";

/**
 * usePendingApprovals — returns the count of pending approvals for sidebar badge.
 *
 * Polls GET /api/approvals?status=PENDING every 30s.
 * Falls back to 0 on error (silently — badge is non-critical UI).
 */

import { useState, useEffect } from "react";
import { apiGet } from "@/lib/api-client";

interface ApprovalsResponse {
  data: unknown[];
  total: number;
  page: number;
  pageSize: number;
}

export function usePendingApprovals(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    async function fetchPending() {
      try {
        const result = await apiGet<ApprovalsResponse>(
          "/approvals?status=PENDING&pageSize=1"
        );
        setCount(result.total ?? 0);
      } catch {
        // Non-critical — silently ignore errors (user might not be logged in yet)
      }
    }

    fetchPending();
    const interval = setInterval(fetchPending, 30_000);
    return () => clearInterval(interval);
  }, []);

  return count;
}

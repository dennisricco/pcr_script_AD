"use client";

/**
 * Custom hook for polling a background job's status at a fixed interval.
 *
 * This hook is designed around the fire-and-poll pattern used by both the
 * XLSX export and slice-description pipelines. Once a `jobId` is provided,
 * polling begins automatically and stops as soon as the job reaches a
 * terminal state (`"completed"` or `"failed"`), or when the component unmounts.
 *
 * Usage:
 *   const { status, progress, error } = useJobPoller(jobId);
 */

import { useState, useEffect, useRef } from "react";
import { getJobStatus } from "@/services/upload.service";
import type { JobStatus, JobStatusResponse } from "@/types/upload.types";
import { UPLOAD_POLL_INTERVAL_MS } from "@/lib/constants";

interface UseJobPollerResult {
  data: JobStatusResponse | null;
  status: JobStatus | null;
  progress: number;
  error: string | null;
  isPolling: boolean;
}

const TERMINAL_STATES: JobStatus[] = ["completed", "failed"];

export function useJobPoller(jobId: string | null): UseJobPollerResult {
  const [data, setData] = useState<JobStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const poll = async () => {
      try {
        const result = await getJobStatus(jobId);
        setData(result);
        setError(null);

        // Stop polling once the job has reached a terminal state.
        if (TERMINAL_STATES.includes(result.status)) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Polling failed");
      }
    };

    // Run once immediately, then on interval.
    poll();
    intervalRef.current = setInterval(poll, UPLOAD_POLL_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [jobId]);

  return {
    data,
    status: data?.status ?? null,
    progress: data?.progress ?? 0,
    error,
    isPolling: !!jobId && !TERMINAL_STATES.includes(data?.status ?? "idle"),
  };
}

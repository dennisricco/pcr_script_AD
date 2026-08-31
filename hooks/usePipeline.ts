"use client";

/**
 * usePipeline — state machine for the full 5-stage pipeline workflow.
 *
 * Manages transitions between:
 *   STAGE 1: ticket_selection   — user picks tickets
 *   STAGE 2: script_preview     — previews generated, operator reviews
 *   STAGE 3: approval_request   — operator submits for approval
 *   STAGE 4: await_approval     — waiting for approver decision
 *   STAGE 5: execution          — gate open, jobs triggered, polling active
 *
 * Each stage transition is explicit and forward-only (no skipping).
 * The state is kept entirely client-side; only API calls touch the backend.
 */

import { useState, useCallback } from "react";
import type { ScriptPreview } from "@/types/script.types";
import type { ApprovalRequest } from "@/types/approval.types";
import type { JobStatusResponse } from "@/types/upload.types";
import {
  generateScriptPreviews,
  markPreviewReviewed,
} from "@/services/script.service";
import { submitForApproval, getApprovalById } from "@/services/approval.service";
import {
  triggerExportXlsx,
  triggerSliceDescription,
  getJobStatus,
} from "@/services/upload.service";
import { UPLOAD_POLL_INTERVAL_MS, APPROVAL_POLL_INTERVAL_MS } from "@/lib/constants";
import type { ApprovalSubmitRequest, ApprovalPriority } from "@/types/approval.types";

export type PipelineWorkflowStage =
  | "ticket_selection"
  | "script_preview"
  | "approval_request"
  | "await_approval"
  | "execution";

export interface PipelineState {
  stage: PipelineWorkflowStage;
  selectedTickets: string[];
  previews: ScriptPreview[];
  approval: ApprovalRequest | null;
  exportJob: JobStatusResponse | null;
  sliceJob: JobStatusResponse | null;
  loading: boolean;
  error: string | null;
}

const INITIAL_STATE: PipelineState = {
  stage:           "ticket_selection",
  selectedTickets: [],
  previews:        [],
  approval:        null,
  exportJob:       null,
  sliceJob:        null,
  loading:         false,
  error:           null,
};

export function usePipeline() {
  const [state, setState] = useState<PipelineState>(INITIAL_STATE);

  const setError = useCallback((error: string | null) => {
    setState((s) => ({ ...s, error, loading: false }));
  }, []);

  /** STAGE 1 → 2: Generate script previews for selected tickets. */
  const generatePreviews = useCallback(async (ticketKeys: string[]) => {
    if (ticketKeys.length === 0) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { previews } = await generateScriptPreviews({ ticketKeys });
      setState((s) => ({
        ...s,
        selectedTickets: ticketKeys,
        previews,
        stage:   "script_preview",
        loading: false,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview generation failed.");
    }
  }, [setError]);

  /** STAGE 2: Mark a single preview as reviewed by the operator. */
  const reviewPreview = useCallback(async (previewId: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const updated = await markPreviewReviewed(previewId);
      setState((s) => ({
        ...s,
        loading: false,
        previews: s.previews.map((p) => p.id === previewId ? updated : p),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark as reviewed.");
    }
  }, [setError]);

  /** Advance to approval_request stage once all previews are reviewed. */
  const proceedToApproval = useCallback(() => {
    setState((s) => ({ ...s, stage: "approval_request" }));
  }, []);

  /** STAGE 3 → 4: Submit ApprovalRequest and begin polling. */
  const submitApproval = useCallback(async (payload: ApprovalSubmitRequest) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const approval = await submitForApproval(payload);
      setState((s) => ({
        ...s,
        approval,
        stage:   "await_approval",
        loading: false,
      }));

      // Start polling for approval status changes.
      _pollApproval(approval.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    }
  }, [setError]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Internal: polls approval status until it reaches a terminal state. */
  const _pollApproval = useCallback((approvalId: string) => {
    const interval = setInterval(async () => {
      try {
        const updated = await getApprovalById(approvalId);
        setState((s) => ({ ...s, approval: updated }));

        if (updated.status === "APPROVED") {
          clearInterval(interval);
          setState((s) => ({ ...s, stage: "execution" }));
        } else if (
          updated.status === "REJECTED" ||
          updated.status === "EXPIRED" ||
          updated.status === "CANCELLED"
        ) {
          clearInterval(interval);
        }
      } catch {
        // Silently retry on transient errors
      }
    }, APPROVAL_POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  /** STAGE 5: Trigger XLSX export job. */
  const triggerExport = useCallback(async () => {
    if (!state.approval || state.approval.status !== "APPROVED") return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await triggerExportXlsx({
        ticketKeys: state.selectedTickets,
        approvalId: state.approval.id,
      });
      setState((s) => ({
        ...s,
        loading: false,
        exportJob: { jobId: res.jobId, type: "export-xlsx", status: res.status },
      }));
      _pollJob(res.jobId, "export");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export trigger failed.");
    }
  }, [state.approval, state.selectedTickets, setError]); // eslint-disable-line react-hooks/exhaustive-deps

  /** STAGE 5: Trigger slice-description job. */
  const triggerSlice = useCallback(async () => {
    if (!state.approval || state.approval.status !== "APPROVED") return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await triggerSliceDescription({
        ticketKeys: state.selectedTickets,
        approvalId: state.approval.id,
      });
      setState((s) => ({
        ...s,
        loading: false,
        sliceJob: { jobId: res.jobId, type: "slice-description", status: res.status },
      }));
      _pollJob(res.jobId, "slice");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Slice trigger failed.");
    }
  }, [state.approval, state.selectedTickets, setError]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Internal: polls a job until terminal. */
  const _pollJob = useCallback(
    (jobId: string, type: "export" | "slice") => {
      const interval = setInterval(async () => {
        try {
          const status = await getJobStatus(jobId);
          setState((s) => ({
            ...s,
            exportJob: type === "export" ? status : s.exportJob,
            sliceJob:  type === "slice"  ? status : s.sliceJob,
          }));
          if (status.status === "completed" || status.status === "failed") {
            clearInterval(interval);
          }
        } catch {
          // Silently retry
        }
      }, UPLOAD_POLL_INTERVAL_MS);
    },
    []
  );

  /** Reset entire pipeline (start over from ticket selection). */
  const reset = useCallback(() => setState(INITIAL_STATE), []);

  /** Go back to the previous stage (e.g., rejection → back to preview). */
  const goBack = useCallback(() => {
    setState((s) => {
      const prev: Record<PipelineWorkflowStage, PipelineWorkflowStage> = {
        ticket_selection: "ticket_selection",
        script_preview:   "ticket_selection",
        approval_request: "script_preview",
        await_approval:   "approval_request",
        execution:        "await_approval",
      };
      return { ...s, stage: prev[s.stage], error: null };
    });
  }, []);

  return {
    state,
    generatePreviews,
    reviewPreview,
    proceedToApproval,
    submitApproval,
    triggerExport,
    triggerSlice,
    reset,
    goBack,
  };
}

"use client";

/**
 * Client-side pagination wrapper for the Execution Log page.
 *
 * Thin wrapper around the generic Pagination component that handles
 * URL-based page navigation, keeping the parent page a pure Server Component.
 */

import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/ui/Pagination";

interface ExecutionLogPaginationProps {
  page: number;
  pageSize: number;
  total: number;
}

export default function ExecutionLogPagination({
  page,
  pageSize,
  total,
}: ExecutionLogPaginationProps) {
  const router       = useRouter();
  const searchParams = useSearchParams();

  function handlePageChange(newPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    router.push(`?${params.toString()}`);
  }

  return (
    <Pagination
      page={page}
      pageSize={pageSize}
      total={total}
      onPageChange={handlePageChange}
    />
  );
}

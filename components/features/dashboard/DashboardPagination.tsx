"use client";

/**
 * Client-side wrapper around Pagination specifically for the Dashboard page.
 *
 * Because Pagination's `onPageChange` requires client-side router navigation,
 * this thin wrapper adds the `useRouter` logic and keeps the main Dashboard
 * page file a pure Server Component.
 */

import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/ui/Pagination";

interface DashboardPaginationProps {
  page: number;
  pageSize: number;
  total: number;
}

export default function DashboardPagination({
  page,
  pageSize,
  total,
}: DashboardPaginationProps) {
  const router = useRouter();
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

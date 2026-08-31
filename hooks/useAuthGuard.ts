"use client";

/**
 * useAuthGuard — redirects unauthenticated users to /login.
 * Uses real session from lib/auth.ts (sessionStorage-backed JWT session).
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRealSession, realLogout } from "@/lib/auth";
import type { RealSession } from "@/lib/auth";

export function useAuthGuard() {
  const router = useRouter();
  const [session, setSession] = useState<RealSession | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const s = getRealSession();
    if (!s) {
      router.replace("/login");
    } else {
      setSession(s);
    }
    setChecked(true);
  }, [router]);

  function logout() {
    realLogout();
    router.replace("/login");
  }

  return { session, checked, logout };
}

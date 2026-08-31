/**
 * Real authentication service.
 * Menggantikan lib/mock/auth.mock.ts saat BE sudah aktif.
 *
 * Token disimpan di sessionStorage (bukan localStorage) agar otomatis
 * bersih saat browser ditutup — sesuai kebijakan keamanan internal.
 *
 * Cara switch dari mock ke real:
 *   1. Pastikan BE sudah jalan di NEXT_PUBLIC_API_BASE_URL
 *   2. Di login/page.tsx: ganti import mockLogin → import { realLogin } dari sini
 *   3. Di Topbar/useAuthGuard: ganti getSession() → getRealSession() dari sini
 */

import type { SessionUser } from "@/types/auth.types";

const SESSION_KEY = "pcrad-session-v2";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001/api";

export interface RealSession {
  user:        SessionUser;
  accessToken: string;
  expiresAt:   string;
}

// ─── Login ────────────────────────────────────────────────────────────────────

/**
 * Panggil POST /api/auth/login ke BE.
 * Simpan JWT + user info ke sessionStorage.
 */
export async function realLogin(
  email: string,
  password: string
): Promise<{ success: true; session: RealSession } | { success: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: email, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return {
        success: false,
        error: (body as { message?: string }).message ?? "Login gagal. Coba lagi.",
      };
    }

    const data = (await res.json()) as {
      accessToken: string;
      expiresAt:   string;
      user:        SessionUser;
    };

    const session: RealSession = {
      user:        data.user,
      accessToken: data.accessToken,
      expiresAt:   data.expiresAt,
    };

    if (typeof window !== "undefined") {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }

    return { success: true, session };
  } catch {
    return { success: false, error: "Tidak dapat terhubung ke server. Pastikan BE sudah berjalan." };
  }
}

// ─── Session ──────────────────────────────────────────────────────────────────

/** Baca session aktif dari sessionStorage. Null jika belum login atau expired. */
export function getRealSession(): RealSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as RealSession;
    // Cek expiry
    if (new Date(session.expiresAt) < new Date()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

/** Ambil token dari session aktif — dipakai api-client untuk inject Authorization header. */
export function getAccessToken(): string | null {
  return getRealSession()?.accessToken ?? null;
}

/** Logout — hapus session dan redirect ke login. */
export function realLogout(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

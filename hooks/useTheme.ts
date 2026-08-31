"use client";

/**
 * Re-export useTheme from ThemeContext so all existing imports still work.
 * The actual state lives in ThemeProvider (in AppShell) — shared across
 * Sidebar, Topbar, and any other component that calls useTheme().
 */
export { useTheme } from "@/contexts/ThemeContext";

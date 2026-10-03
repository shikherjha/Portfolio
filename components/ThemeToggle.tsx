"use client";

import { useCallback } from "react";

/** Flips data-theme on <html>; the choice is remembered. The initial value is set by an inline script in <head> so there is no flash. */
export default function ThemeToggle() {
  const flip = useCallback(() => {
    const root = document.documentElement;
    const current =
      root.dataset.theme ?? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    const next = current === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }, []);

  return (
    <button type="button" onClick={flip} aria-label="Toggle light and dark theme" className="pill mono" style={{ width: 36, padding: 0, justifyContent: "center" }}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 1.8a6.2 6.2 0 0 0 0 12.4z" fill="currentColor" />
      </svg>
    </button>
  );
}

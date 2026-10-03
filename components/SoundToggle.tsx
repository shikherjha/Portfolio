"use client";

import { useSyncExternalStore } from "react";
import { soundStore, toggleSound } from "@/lib/audio/store";

/**
 * Sound is opt-in. Nothing is downloaded or created until this is pressed — the
 * engine is a separate chunk behind a dynamic import inside the store.
 */
export default function SoundToggle({ variant = "nav" }: { variant?: "nav" | "hero" }) {
  const s = useSyncExternalStore(soundStore.subscribe, soundStore.getSnapshot, soundStore.getServerSnapshot);
  const on = s.status === "on";
  const label =
    s.status === "loading" ? "Tuning…" : s.status === "error" ? "Sound unavailable" : on ? `Sound on · ${s.chord}` : variant === "hero" ? "Hear the loop" : "Sound";

  return (
    <button
      type="button"
      onClick={toggleSound}
      aria-pressed={on}
      className="pill mono"
      style={variant === "hero" ? { height: 46, padding: "0 20px 0 18px" } : undefined}
      disabled={s.status === "loading"}
    >
      <span className="eq" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="tnum">{label}</span>
      <span className="sr-only" role="status" aria-live="polite">
        {s.status === "loading" ? "Loading sound" : s.status === "error" ? "Sound could not start" : on ? "Sound on" : "Sound off"}
      </span>
    </button>
  );
}

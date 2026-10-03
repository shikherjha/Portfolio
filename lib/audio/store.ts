import { HARMONY } from "./harmony";
import type { HealEvent } from "@/lib/lattice/sim";

/**
 * A ~40-line external store. React reads it through useSyncExternalStore; the
 * lattice and the section spy call straight into it without re-rendering anyone.
 * The engine itself (≈6 KB) is only fetched when the visitor first turns sound on.
 */
export type SoundState = {
  status: "off" | "loading" | "on" | "error";
  chord: string;
  section: string;
};

let state: SoundState = { status: "off", chord: HARMONY.top.chord, section: "top" };
const listeners = new Set<() => void>();
let engine: import("./engine").AudioEngine | null = null;
let pendingSection = "top";

function set(patch: Partial<SoundState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const soundStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => state,
};

export async function toggleSound() {
  if (state.status === "loading") return;
  if (state.status === "on") {
    engine?.stop();
    set({ status: "off" });
    return;
  }
  set({ status: "loading" });
  try {
    if (!engine) {
      const mod = await import("./engine");
      engine = new mod.AudioEngine();
    }
    await engine.start();
    engine.setSection(pendingSection);
    set({ status: "on", chord: HARMONY[pendingSection]?.chord ?? "Dm" });
  } catch (err) {
    console.warn("[sound] could not start", err);
    set({ status: "error" });
  }
}

export function setSection(id: string) {
  if (!HARMONY[id] || id === pendingSection) return;
  pendingSection = id;
  set({ section: id, chord: HARMONY[id].chord });
  if (state.status === "on") engine?.setSection(id);
}

export function heal(ev: HealEvent) {
  if (state.status === "on") engine?.heal(ev);
}

export function uiTick() {
  if (state.status === "on") engine?.tick();
}

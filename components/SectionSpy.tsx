"use client";

import { useEffect } from "react";
import { setSection, uiTick } from "@/lib/audio/store";

/**
 * One IntersectionObserver for the whole page. It tags <html data-section="…"> (which
 * the nav styles from CSS alone) and tells the sound store which chord we are in.
 * Also delegates the hover tick for anything marked data-tick.
 */
export default function SectionSpy() {
  useEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = (e.target as HTMLElement).dataset.section!;
          root.dataset.section = id;
          setSection(id);
        }
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 },
    );
    targets.forEach((t) => io.observe(t));

    const onOver = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      const el = (ev.target as Element | null)?.closest?.("[data-tick]");
      if (el) uiTick();
    };
    document.addEventListener("pointerover", onOver, { passive: true });

    return () => {
      io.disconnect();
      document.removeEventListener("pointerover", onOver);
    };
  }, []);

  return null;
}

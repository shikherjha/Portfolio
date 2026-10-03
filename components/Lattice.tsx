"use client";

import { useEffect, useRef } from "react";
import { Lattice as Sim } from "@/lib/lattice/sim";
import { draw, readPalette, type Palette } from "@/lib/lattice/draw";
import { STEP_MS, transportOrigin } from "@/lib/transport";
import { heal } from "@/lib/audio/store";

/**
 * The only client-side canvas on the page. Server HTML paints a CSS dot grid in
 * the same spacing first (see .hero-field), so there is no empty frame before this
 * mounts. It sleeps when off-screen or when the tab is hidden.
 */
export default function Lattice() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sim = new Sim({ t0: transportOrigin(), stepMs: STEP_MS });
    let dpr = 1;
    let pal: Palette = readPalette(el);
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let lastMove = last;
    let rect = el.getBoundingClientRect();
    let rectDirty = false;
    const refreshRect = () => {
      rectDirty = false;
      rect = el.getBoundingClientRect();
    };
    const markDirty = () => {
      if (rectDirty) return;
      rectDirty = true;
      requestAnimationFrame(refreshRect);
    };

    const size = () => {
      refreshRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);
      sim.resize(rect.width, rect.height);
      sim.entropy = !reduce.matches;
      if (reduce.matches) sim.seedStatic(18);
      pal = readPalette(el);
      cv.dataset.ready = "true";
      if (reduce.matches) draw(ctx, sim, dpr, pal, false);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const dt = now - last;
      last = now;
      const ev = sim.update(now, dt);
      if (ev) heal(ev);
      draw(ctx, sim, dpr, pal, true);
    };

    const start = () => {
      if (raf || reduce.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const ro = new ResizeObserver(() => size());
    ro.observe(el);
    size();

    // pointer — listened on window because text sits above the canvas
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (e.clientY < rect.top - 40 || e.clientY > rect.bottom + 40) {
        sim.pointerLeave();
        return;
      }
      const t = performance.now();
      sim.pointerMove(e.clientX - rect.left, e.clientY - rect.top, t - lastMove);
      lastMove = t;
    };
    const onDown = (e: PointerEvent) => {
      if (e.clientY < rect.top || e.clientY > rect.bottom) return;
      sim.shock(e.clientX - rect.left, e.clientY - rect.top);
    };
    const onLeave = () => sim.pointerLeave();

    window.addEventListener("scroll", markDirty, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(el);

    const onVis = () => (document.hidden ? stop() : visible && start());
    document.addEventListener("visibilitychange", onVis);

    // re-read colours when the theme flips
    const mo = new MutationObserver(() => {
      pal = readPalette(el);
      if (reduce.matches) draw(ctx, sim, dpr, pal, false);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => (pal = readPalette(el));
    mq.addEventListener("change", onScheme);

    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", onScheme);
      window.removeEventListener("scroll", markDirty);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0" aria-hidden="true">
      <canvas ref={canvas} className="lattice-canvas block h-full w-full" />
    </div>
  );
}

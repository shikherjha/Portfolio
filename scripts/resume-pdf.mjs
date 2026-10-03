#!/usr/bin/env node
/**
 * Renders /resume to public/Shikher-Jha-Resume.pdf with a headless Chromium-family browser.
 *
 *   npm run build && npm start        # in one terminal
 *   npm run resume:pdf                # in another
 *
 * Env: RESUME_URL (default http://localhost:3000/resume), CHROME_PATH (auto-detected on macOS/Linux).
 */
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const url = process.env.RESUME_URL ?? "http://localhost:3000/resume";
const out = resolve("public/Shikher-Jha-Resume.pdf");
const candidates = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) {
  console.error("No Chrome/Chromium found. Set CHROME_PATH.");
  process.exit(1);
}
execFileSync(
  chrome,
  ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=4000", `--print-to-pdf=${out}`, url],
  { stdio: "inherit" },
);
console.log(`wrote ${out} (${(statSync(out).size / 1024).toFixed(0)} KB)`);

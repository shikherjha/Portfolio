import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

/** Fetch a TTF subset from Google Fonts for just the glyphs we draw. Falls back silently to the default font. */
async function font(family: string, text: string, italic = false): Promise<ArrayBuffer | undefined> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}:ital,wght@${italic ? "1" : "0"},400&text=${encodeURIComponent(text)}`,
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return undefined;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return undefined;
  }
}

const COLS = 10;
const DOTS = Array.from({ length: 6 * COLS }, (_, i) => i);
const DRIFT = new Set([3, 14, 22, 33, 47, 56]);
const OK = new Set([8, 29, 41]);

export async function renderOg({ kicker, lead, em, sub }: { kicker: string; lead: string; em?: string; sub?: string }) {
  const glyphs = `${lead} ${em ?? ""} ${kicker} ${sub ?? ""} Shikher Jha`;
  const [reg, ital] = await Promise.all([font("Newsreader", glyphs), font("Newsreader", glyphs, true)]);
  const fonts = [
    reg && { name: "Newsreader", data: reg, weight: 400 as const, style: "normal" as const },
    ital && { name: "Newsreader", data: ital, weight: 400 as const, style: "italic" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400; style: "normal" | "italic" }[];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0a0c0b", color: "#ece8dc", padding: 72, position: "relative" }}>
        <div style={{ position: "absolute", right: 56, top: 56, display: "flex", flexWrap: "wrap", width: COLS * 52, gap: 0 }}>
          {DOTS.map((i) => (
            <div key={i} style={{ width: 52, height: 52, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div
                style={{
                  width: DRIFT.has(i) ? 11 : OK.has(i) ? 11 : 6,
                  height: DRIFT.has(i) ? 11 : OK.has(i) ? 11 : 6,
                  borderRadius: 99,
                  background: DRIFT.has(i) ? "#ff8a3d" : OK.has(i) ? "#62e0a2" : "rgba(236,232,220,0.28)",
                  marginLeft: DRIFT.has(i) ? 14 : 0,
                  marginTop: DRIFT.has(i) ? -10 : 0,
                }}
              />
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "rgba(236,232,220,0.6)" }}>
          <div style={{ width: 14, height: 14, borderRadius: 99, background: "#62e0a2" }} />
          {kicker}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Newsreader", fontSize: 128, lineHeight: 1, letterSpacing: -4, maxWidth: 980, columnGap: 30 }}>
            <span>{lead}</span>
            {em ? <span style={{ fontStyle: "italic" }}>{em}</span> : null}
          </div>
          {sub ? (
            <div style={{ marginTop: 28, fontSize: 30, color: "rgba(236,232,220,0.66)", maxWidth: 900, lineHeight: 1.3 }}>{sub}</div>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 40, fontSize: 24, color: "rgba(236,232,220,0.78)" }}>
          <span>Samora · YC W26</span>
          <span style={{ color: "rgba(236,232,220,0.3)" }}>/</span>
          <span>StoreOS · Founder</span>
          <span style={{ color: "rgba(236,232,220,0.3)" }}>/</span>
          <span>Amazon · Incoming</span>
        </div>
      </div>
    ),
    { ...ogSize, fonts: fonts.length ? fonts : undefined },
  );
}

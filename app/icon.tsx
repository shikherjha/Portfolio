import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  const dots = Array.from({ length: 9 }, (_, i) => i);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0a0c0b", borderRadius: 14, display: "flex", flexWrap: "wrap", padding: 8 }}>
        {dots.map((i) => (
          <div key={i} style={{ width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                width: i === 4 ? 12 : 7,
                height: i === 4 ? 12 : 7,
                borderRadius: 99,
                background: i === 4 ? "#62e0a2" : i === 2 ? "#ff8a3d" : "rgba(236,232,220,0.55)",
                marginLeft: i === 2 ? 4 : 0,
                marginTop: i === 2 ? -3 : 0,
              }}
            />
          </div>
        ))}
      </div>
    ),
    size,
  );
}

import { renderOg, ogSize, ogContentType } from "@/lib/og";

export const alt = "Shikher Jha | Software that keeps its promises";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOg({ kicker: "Shikher Jha · Systems and product engineer", lead: "Software that keeps its", em: "promises." });
}

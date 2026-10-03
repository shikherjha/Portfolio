import { renderOg, ogSize, ogContentType } from "@/lib/og";
import { caseBySlug, caseStudies } from "@/lib/case-studies";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Case study";

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = caseBySlug(slug)!;
  return renderOg({ kicker: `Case study · ${c.role}`, lead: c.title, sub: c.thesis });
}

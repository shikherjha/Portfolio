import type { Metadata, Viewport } from "next";
import { Newsreader, Hanken_Grotesk, Martian_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import SectionSpy from "@/components/SectionSpy";
import { site } from "@/lib/content";

// One static weight instead of the opsz+wght variable file: ~46 KB instead of ~272 KB.
const display = Newsreader({
  subsets: ["latin"],
  weight: "300",
  style: ["normal", "italic"],
  variable: "--f-display",
  display: "swap",
});
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-body", display: "swap" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.title,
    description: site.description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0c0b" },
    { media: "(prefers-color-scheme: light)", color: "#eeeae0" },
  ],
  colorScheme: "dark light",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  jobTitle: "Founding Engineer",
  worksFor: { "@type": "Organization", name: "Samora AI", url: site.links.samora },
  affiliation: [{ "@type": "Organization", name: "StoreOS", url: site.links.storeos }],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Guru Gobind Singh Indraprastha University" },
  knowsAbout: ["Distributed systems", "Workflow orchestration", "Kubernetes", "Voice AI", "LLM agents", "Observability"],
  sameAs: [site.links.github, site.links.linkedin, site.links.codeforces, site.links.leetcode],
};

// Runs before first paint: applies a saved theme choice so there is never a flash of the wrong one.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-[var(--ink)] focus:px-3 focus:py-2 focus:text-[var(--bg)]">
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <SectionSpy />
      </body>
    </html>
  );
}

import Link from "next/link";
import { site } from "@/lib/content";

export default function ContactSection() {
  return (
    <section id="contact" data-section="contact" className="section" style={{ paddingBottom: 40 }}>
      <div className="wrap">
        <p className="mono faint mb-10 flex items-center gap-3">
          <span className="tnum">08</span>
          <span className="inline-block h-px w-8 bg-[var(--rule-2)]" aria-hidden="true" />
          Contact
        </p>
        <h2 className="display reveal" style={{ fontSize: "clamp(3.2rem, 11vw, 11rem)", maxWidth: "12ch" }}>
          Let’s build something <em>that holds.</em>
        </h2>

        <div className="mt-14 grid gap-12 min-[900px]:grid-cols-12">
          <p className="muted max-w-[30rem] text-[1.1rem] min-[900px]:col-span-5">
            I talk to founders, investors and teams building things that have to work when it counts. If that’s you, write. I read everything.
          </p>
          <div className="min-[900px]:col-span-7">
            <a href={`mailto:${site.email}`} className="display block break-all text-[clamp(1.6rem,4vw,3.2rem)] underline decoration-[var(--rule-2)] underline-offset-[10px] transition-colors hover:decoration-[var(--ok)]" data-tick>
              {site.email}
            </a>
            <ul role="list" className="mono m-0 mt-10 flex list-none flex-wrap gap-x-8 gap-y-4 p-0">
              {[
                ["LinkedIn", site.links.linkedin],
                ["GitHub", site.links.github],
                ["storeos.in", site.links.storeos],
                ["Codeforces", site.links.codeforces],
                ["LeetCode", site.links.leetcode],
              ].map(([l, h]) => (
                <li key={l}>
                  <a href={h} target="_blank" rel="noreferrer" className="nav-link" data-tick>
                    {l} ↗
                  </a>
                </li>
              ))}
              <li>
                <Link href="/resume" className="nav-link" data-tick>
                  Résumé →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <footer className="mono faint mt-28 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] py-6">
          <span>© 2026 {site.name}</span>
          <span className="flex items-center gap-2">
            <span className="dot" aria-hidden="true" /> All systems reconciled
          </span>
          <a href="#top" className="nav-link">
            Back to top ↑
          </a>
        </footer>
      </div>
    </section>
  );
}

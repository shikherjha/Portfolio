import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Diagram from "@/components/Diagram";
import { caseBySlug, caseStudies } from "@/lib/case-studies";
import { site } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = caseBySlug(slug);
  if (!c) return {};
  return {
    title: `${c.title}: case study`,
    description: c.thesis,
    alternates: { canonical: `/work/${c.slug}` },
    openGraph: { title: `${c.title}: ${c.thesis}`, description: c.summary, url: `/work/${c.slug}`, type: "article" },
    twitter: { card: "summary_large_image", title: `${c.title}: ${c.thesis}` },
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = caseBySlug(slug);
  if (!c) notFound();
  const i = caseStudies.findIndex((x) => x.slug === slug);
  const next = caseStudies[(i + 1) % caseStudies.length];

  return (
    <article className="pt-[calc(var(--nav-h)+28px)]">
      <header className="wrap pb-16 pt-10 min-[900px]:pb-24">
        <Link href="/#work" className="mono faint nav-link inline-block" data-tick>
          ← All work
        </Link>
        <p className="mono faint mt-12 flex items-center gap-3">
          <span className="dot" aria-hidden="true" /> Case study · {c.period} · {c.role}
        </p>
        <h1 className="display mt-6" style={{ fontSize: "clamp(3.6rem, 12vw, 11rem)" }}>
          {c.title}
        </h1>
        <p className="display mt-8 max-w-[24ch] text-[clamp(1.7rem,3.6vw,3rem)] leading-[1.08]" style={{ fontWeight: 340, letterSpacing: "-0.02em" }}>
          <em>{c.thesis}</em>
        </p>
        <p className="muted mt-10 max-w-[44rem] text-[1.12rem] leading-relaxed">{c.summary}</p>
        {c.links[0] ? (
          <div className="mt-8">
            <a href={c.links[0].href} target="_blank" rel="noreferrer" className="btn btn-ghost" data-tick>
              {c.links[0].label} <span className="arrow">↗</span>
            </a>
          </div>
        ) : null}

        <dl className="m-0 mt-14 grid gap-0 border-t border-[var(--rule)] min-[760px]:grid-cols-4">
          {c.numbers.map((n) => (
            <div key={n.k} className="border-b border-[var(--rule)] py-5 min-[760px]:border-b-0 min-[760px]:pr-6 min-[760px]:pt-6">
              <dt className="mono faint">{n.k}</dt>
              <dd className="m-0 mt-2 text-[1.02rem] leading-snug">{n.v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="section">
        <div className="wrap cols">
          <h2 className="mono faint lead mb-6 font-normal">The problem</h2>
          <div className="body max-w-[46rem]">
            {c.problem.map((p) => (
              <p key={p} className="display reveal mb-8 text-[clamp(1.4rem,2.4vw,1.9rem)] leading-[1.25]" style={{ fontWeight: 340, letterSpacing: "-0.012em" }}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="cols">
            <h2 className="mono faint lead mb-6 font-normal">How it’s built</h2>
            <p className="muted body mb-12 max-w-[40rem]">{c.architecture.intro}</p>
          </div>
          <div className="reveal overflow-x-auto border border-[var(--rule)] p-4 min-[760px]:p-8">
            <div className="min-w-[900px]">
              <Diagram spec={c.architecture.diagram} id={`d-${c.slug}`} label={`${c.title} architecture diagram`} />
            </div>
          </div>
          <p className="mono faint mt-3 min-[1000px]:hidden">Scroll the diagram sideways →</p>
          <div className="cols mt-14">
            <dl className="body m-0 grid gap-x-12 min-[900px]:grid-cols-2">
              {c.architecture.notes.map((n) => (
                <div key={n.t} className="reveal border-t border-[var(--rule)] py-6">
                  <dt className="text-[1.08rem] font-medium">{n.t}</dt>
                  <dd className="muted m-0 mt-2 text-[0.97rem]">{n.d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap cols">
          <h2 className="mono faint lead mb-6 font-normal">Decisions that cost something</h2>
          <div className="body">
            {c.decisions.map((d, k) => (
              <div key={d.title} className="row reveal min-[900px]:grid-cols-12">
                <p className="mono faint tnum min-[900px]:col-span-1">0{k + 1}</p>
                <div className="min-[900px]:col-span-7">
                  <h3 className="display text-[1.9rem] leading-[1.08] min-[900px]:text-[2.3rem]">{d.title}</h3>
                  <p className="muted mt-3 max-w-[36rem]">{d.body}</p>
                </div>
                <p className="min-[900px]:col-span-4">
                  <span className="mono faint block">The cost</span>
                  <span className="mt-2 block text-[0.97rem]">{d.cost}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap cols">
          <h2 className="mono faint lead mb-6 font-normal">What went wrong, and what it taught me</h2>
          <div className="body max-w-[46rem]">
            <h3 className="display reveal text-[clamp(2rem,4vw,3.2rem)] leading-[1.05]">{c.story.title}</h3>
            <p className="muted reveal mt-6 text-[1.1rem] leading-relaxed">{c.story.body}</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap cols">
          <h2 className="mono faint lead mb-6 font-normal">Stack &amp; links</h2>
          <div className="body">
            <div className="flex flex-wrap gap-2">
              {c.stack.map((s) => (
                <span key={s} className="tag">
                  {s}
                </span>
              ))}
            </div>
            <ul role="list" className="mono m-0 mt-8 flex list-none flex-wrap gap-x-8 gap-y-3 p-0">
              {c.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noreferrer" className="nav-link" data-tick>
                    {l.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 48 }}>
        <div className="wrap">
          <Link href={`/work/${next.slug}`} className="row group block !border-t-0 !py-0" data-tick>
            <p className="mono faint">Next case study</p>
            <p className="display mt-4 text-[clamp(2.6rem,8vw,7rem)] leading-none">
              {next.title} <span className="arrow faint">→</span>
            </p>
          </Link>
          <footer className="mono faint mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] py-6">
            <span>© 2026 {site.name}</span>
            <Link href="/#contact" className="nav-link">
              Get in touch →
            </Link>
          </footer>
        </div>
      </section>
    </article>
  );
}

import Link from "next/link";
import SectionHead from "../SectionHead";
import Glyph from "../Glyph";
import { projects, alsoBuilt, type Project } from "@/lib/content";

function Facts({ facts }: { facts: Project["facts"] }) {
  if (!facts.length) return null;
  return (
    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
      {facts.map((f) => (
        <div key={f.k}>
          <dt className="mono faint">{f.k}</dt>
          <dd className="m-0 mt-1 text-[0.95rem]">{f.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Body({ p }: { p: Project }) {
  return (
    <>
      <div className="min-[900px]:col-span-3">
        <p className="mono tnum">{p.period}</p>
        <p className="mono faint mt-2">{p.kind}</p>
        <p className="mono faint mt-1">{p.role}</p>
      </div>
      <div className="min-[900px]:col-span-6">
        <h3 className="display text-[2.3rem] leading-none min-[900px]:text-[3.2rem]">
          {p.name}
          {p.caseStudy ? <span className="arrow faint ml-3 text-[0.6em]">↗</span> : null}
        </h3>
        <p className="muted mt-4 max-w-[36rem]">{p.line}</p>
        <Facts facts={p.facts} />
        {p.bullets ? (
          <ul role="list" className="muted m-0 mt-5 max-w-[38rem] list-none space-y-2 p-0 text-[0.95rem]">
            {p.bullets.map((b) => (
              <li key={b} className="flex gap-3">
                <span className="mt-[0.62em] h-px w-3 shrink-0 bg-[var(--ink-3)]" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="flex flex-col items-start gap-5 min-[900px]:col-span-3 min-[900px]:items-end">
        <Glyph seed={p.slug} />
        <div className="flex flex-wrap gap-2 min-[900px]:justify-end">
          {p.stack.slice(0, 5).map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

export default function WorkSection() {
  return (
    <section id="work" data-section="work" className="section">
      <div className="wrap">
        <SectionHead index="03" label="Work" title={<>Systems I’ve shipped, <em>with the receipts.</em></>} />
        <div className="cols">
          <div className="body">
            {projects.map((p) =>
              p.caseStudy ? (
                <Link key={p.slug} href={`/work/${p.slug}`} className="row reveal min-[900px]:grid-cols-12" data-tick aria-label={`${p.name} — read the case study`}>
                  <Body p={p} />
                </Link>
              ) : (
                <div key={p.slug} className="row reveal min-[900px]:grid-cols-12">
                  <Body p={p} />
                </div>
              ),
            )}

            <div className="reveal mt-20">
              <p className="mono faint mb-6">Also built</p>
              <ul role="list" className="m-0 grid list-none gap-x-10 p-0 min-[900px]:grid-cols-2">
                {alsoBuilt.map((a) => (
                  <li key={a.name} className="border-t border-[var(--rule)] py-5">
                    <a href={a.href} target="_blank" rel="noreferrer" className="group block" data-tick>
                      <span className="flex items-baseline justify-between gap-4">
                        <span className="display text-[1.5rem]">{a.name}</span>
                        <span className="arrow faint">↗</span>
                      </span>
                      <span className="muted mt-2 block text-[0.95rem]">{a.note}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import SectionHead from "../SectionHead";
import { build } from "@/lib/content";

export default function BuildSection() {
  // evaluated on the server at build / revalidate time — this is a real receipt, not copy
  const renderedAt = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
  const region = process.env.VERCEL_REGION ?? "local";
  const receipt: [string, string][] = [
    ["rendered", renderedAt],
    ["runtime", "Next.js · React Server Components"],
    ["revalidate", "hourly (ISR) · live stats daily"],
    ["region", region],
    ["commit", commit],
  ];
  return (
    <section id="build" data-section="build" className="section">
      <div className="wrap">
        <SectionHead index="07" label="Under the hood" title={<>The site is also <em>a spec.</em></>} />
        <div className="cols">
          <div className="body">
            <p className="display reveal mb-14 max-w-[30ch] text-[1.7rem] leading-[1.18] min-[900px]:text-[2.1rem]" style={{ fontWeight: 340, letterSpacing: "-0.015em" }}>
              {build.intro}
            </p>
            <div className="grid gap-12 min-[1000px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div>
                {build.facts.map((f) => (
                  <div key={f.k} className="row reveal">
                    <h3 className="text-[1.1rem] font-medium">{f.k}</h3>
                    <p className="muted max-w-[34rem] text-[0.97rem]">{f.v}</p>
                  </div>
                ))}
              </div>
              <aside aria-label="Build receipt" className="reveal h-fit border border-[var(--rule-2)] p-6 min-[1000px]:sticky min-[1000px]:top-28">
                <p className="mono faint mb-5 flex items-center gap-2">
                  <span className="dot" aria-hidden="true" /> Build receipt
                </p>
                <dl className="m-0 grid gap-3">
                  {receipt.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-6 border-t border-[var(--rule)] pt-3">
                      <dt className="mono faint">{k}</dt>
                      <dd className="mono m-0 text-right normal-case" style={{ textTransform: "none", letterSpacing: 0 }}>
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </div>

            <div className="reveal mt-20 border-t border-[var(--rule)] pt-10">
              <p className="mono faint mb-6 flex items-center gap-2">
                <span className="dot" aria-hidden="true" /> Measured · {build.measured.date} · production build
              </p>
              <dl className="m-0 grid gap-x-12 min-[900px]:grid-cols-2">
                {build.measured.rows.map((r) => (
                  <div key={r.k} className="border-t border-[var(--rule)] py-5">
                    <dt className="mono faint">{r.k}</dt>
                    <dd className="m-0 mt-2 text-[0.98rem]">{r.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

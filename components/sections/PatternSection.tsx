import SectionHead from "../SectionHead";
import { pattern } from "@/lib/content";

function LoopDiagram() {
  return (
    <svg viewBox="0 0 220 220" className="block w-full max-w-[210px]" role="img" aria-label="A control loop: observe, diff, act — repeating.">
      <circle cx="110" cy="110" r="78" fill="none" stroke="var(--rule-2)" strokeWidth="1" />
      <circle className="loop-ring" cx="110" cy="110" r="78" fill="none" stroke="var(--ok)" strokeWidth="1.2" strokeOpacity="0.7" />
      {[
        { a: -90, t: "observe" },
        { a: 30, t: "diff" },
        { a: 150, t: "act" },
      ].map(({ a, t }) => {
        const x = 110 + Math.cos((a * Math.PI) / 180) * 78;
        const y = 110 + Math.sin((a * Math.PI) / 180) * 78;
        const above = a === -90;
        return (
          <g key={t}>
            <circle cx={x} cy={y} r="5" fill="var(--ok)" />
            <text x={x + (a === 30 ? 12 : a === 150 ? -12 : 0)} y={y + (above ? -14 : a === 30 ? 20 : 20)} textAnchor={a === 30 ? "start" : a === 150 ? "end" : "middle"} fontSize="10" letterSpacing="1.2" fill="var(--ink-2)" fontFamily="var(--font-mono)" style={{ textTransform: "uppercase" }}>
              {t}
            </text>
          </g>
        );
      })}
      <text x="110" y="106" textAnchor="middle" fontSize="11" fill="var(--ink-3)" fontFamily="var(--font-mono)">
        desired
      </text>
      <text x="110" y="122" textAnchor="middle" fontSize="11" fill="var(--ink-3)" fontFamily="var(--font-mono)">
        = observed?
      </text>
    </svg>
  );
}

export default function PatternSection() {
  return (
    <section id="pattern" data-section="pattern" className="section">
      <div className="wrap">
        <SectionHead index="02" label="Pattern" title={<>Same problem, <em>different clothes.</em></>} />
        <div className="cols">
          <div className="lead mb-10 min-[900px]:mb-0">
            <div className="min-[900px]:sticky min-[900px]:top-28">
              <LoopDiagram />
            </div>
          </div>
          <div className="body">
            <p className="display reveal mb-14 max-w-[30ch] text-[1.7rem] leading-[1.18] min-[900px]:text-[2.1rem]" style={{ fontWeight: 340, letterSpacing: "-0.015em" }}>
              {pattern.intro}
            </p>
            {pattern.principles.map((p) => (
              <div key={p.n} className="row reveal min-[900px]:grid-cols-12">
                <p className="mono faint tnum min-[900px]:col-span-1">{p.n}</p>
                <div className="min-[900px]:col-span-6">
                  <h3 className="display text-[1.8rem] leading-[1.08] min-[900px]:text-[2.2rem]">{p.rule}</h3>
                  <p className="muted mt-3 max-w-[34rem]">{p.body}</p>
                </div>
                <ul role="list" className="m-0 list-none space-y-4 p-0 min-[900px]:col-span-5">
                  {p.proof.map((x) => (
                    <li key={x.where + x.what} className="flex gap-3 text-[0.95rem] leading-snug">
                      <span className="tag mt-[1px] h-fit shrink-0">{x.where}</span>
                      <span className="muted">{x.what}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

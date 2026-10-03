import SectionHead from "../SectionHead";
import { now } from "@/lib/content";

export default function NowSection() {
  return (
    <section id="now" data-section="now" className="section">
      <div className="wrap">
        <SectionHead index="01" label="Now" title={<>Two things in motion, <em>one on the way.</em></>} />
        <div className="cols">
          <div className="body">
            {now.map((n) => (
              <div key={n.org} className="row reveal min-[900px]:grid-cols-12">
                <div className="min-[900px]:col-span-4">
                  <h3 className="display text-[2rem] leading-none min-[900px]:text-[2.6rem]">
                    {n.href ? (
                      <a href={n.href} target="_blank" rel="noreferrer" className="underline decoration-[var(--rule-2)] underline-offset-[6px] hover:decoration-[var(--ok)]" data-tick>
                        {n.org}
                      </a>
                    ) : (
                      n.org
                    )}
                  </h3>
                  <p className="mono faint mt-3">{n.role}</p>
                  {n.href && n.host ? (
                    <a href={n.href} target="_blank" rel="noreferrer" className="nav-link mono mt-3 inline-block" data-tick>
                      {n.host} ↗
                    </a>
                  ) : null}
                </div>
                <p className="muted max-w-[34rem] min-[900px]:col-span-6">{n.note}</p>
                <p className="mono flex items-start gap-2 min-[900px]:col-span-2 min-[900px]:justify-end">
                  <span className="dot mt-[3px]" data-s={n.state === "idle" ? "idle" : "ok"} aria-hidden="true" />
                  <span className="muted">{n.stateLabel}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

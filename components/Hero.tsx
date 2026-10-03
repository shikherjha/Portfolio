import Link from "next/link";
import Lattice from "./Lattice";
import SoundToggle from "./SoundToggle";
import { hero, now } from "@/lib/content";

export default function Hero() {
  return (
    <section id="top" data-section="top" className="hero">
      <div className="hero-field" aria-hidden="true">
        <Lattice />
      </div>

      <div className="wrap relative">
        <p className="mono faint mb-6 flex items-center gap-3 sm:mb-8">
          <span className="inline-block h-px w-8 bg-[var(--ink-3)]" aria-hidden="true" />
          {hero.eyebrow}
        </p>

        <h1 className="display">
          {hero.headline.map((line, i) => (
            <span key={line} className="block">
              {i === hero.headline.length - 1 ? <em>{line}</em> : line}
            </span>
          ))}
        </h1>

        <div className="mt-8 grid gap-8 min-[900px]:mt-12 min-[900px]:grid-cols-12 min-[900px]:items-end">
          <p className="muted max-w-[34rem] text-[1.08rem] leading-relaxed min-[900px]:col-span-6 min-[900px]:text-[1.18rem]">{hero.lede}</p>

          <div className="flex flex-wrap items-center gap-3 min-[900px]:col-span-6 min-[900px]:justify-end">
            <Link href="/#work" className="btn btn-solid">
              See the work <span className="arrow">↘</span>
            </Link>
            <Link href="/resume" className="btn btn-ghost">
              Résumé
            </Link>
            <SoundToggle variant="hero" />
          </div>
        </div>

        <div className="mt-10 grid gap-0 border-t border-[var(--rule)] pt-5 min-[760px]:grid-cols-3 min-[760px]:gap-6 sm:mt-14">
          {now.map((n) => (
            <div key={n.org} className="flex items-start gap-3 py-3 min-[760px]:py-0">
              <span className="dot mt-[0.55rem]" data-s={n.state === "idle" ? "idle" : "ok"} aria-hidden="true" />
              <div>
                <div className="text-[1.02rem] font-medium leading-snug">
                  {n.href ? (
                    <a href={n.href} target="_blank" rel="noreferrer" className="underline decoration-[var(--rule-2)] underline-offset-[5px] transition-colors hover:decoration-[var(--ok)]" data-tick>
                      {n.org}
                      <span className="sr-only"> (opens {n.host} in a new tab)</span>
                    </a>
                  ) : (
                    n.org
                  )}
                </div>
                <div className="mono faint mt-1">{n.role}</div>
              </div>
            </div>
          ))}
        </div>

        <p className="mono faint mt-6 flex max-w-[44rem] flex-wrap items-center gap-x-5 gap-y-2 leading-relaxed">
          <span className="inline-flex items-center gap-2">
            <span className="dot" aria-hidden="true" /> reconciled
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="dot" data-s="drift" aria-hidden="true" /> drifted
          </span>
          <span className="normal-case tracking-normal" style={{ textTransform: "none", letterSpacing: 0 }}>
            {hero.legend}
          </span>
        </p>
      </div>
    </section>
  );
}

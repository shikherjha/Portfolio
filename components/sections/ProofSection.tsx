import SectionHead from "../SectionHead";
import RatingChart from "../RatingChart";
import { achievements, site } from "@/lib/content";
import { getStats } from "@/lib/stats";

export default async function ProofSection() {
  const s = await getStats();
  return (
    <section id="proof" data-section="proof" className="section">
      <div className="wrap">
        <SectionHead index="05" label="Proof" title={<>Numbers other people <em>keep.</em></>} />
        <div className="cols">
          <div className="body">
            <ul role="list" className="m-0 grid list-none gap-0 p-0 min-[760px]:grid-cols-2">
              {achievements.map((a) => (
                <li key={a.label} className="reveal border-t border-[var(--rule)] py-7 min-[760px]:pr-8">
                  <p className="display text-[3.4rem] leading-none" style={{ letterSpacing: "-0.04em" }}>
                    {a.big}
                  </p>
                  <p className="mono mt-4">{a.label}</p>
                  <p className="muted mt-2 max-w-[24rem] text-[0.95rem]">{a.sub}</p>
                </li>
              ))}
            </ul>

            <div className="reveal mt-16 border-t border-[var(--rule)] pt-10">
              <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="display text-[2rem]">Competitive programming</h3>
                <p className="mono faint flex items-center gap-2">
                  <span className="dot" data-s={s.live ? "ok" : "idle"} aria-hidden="true" />
                  {s.live ? `Fetched on the server · ${s.asOf}` : `Snapshot · ${s.asOf}`}
                </p>
              </div>

              <div className="grid gap-10 min-[1000px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <dl className="m-0 grid gap-6">
                  {[
                    { name: "Codeforces", tier: s.codeforces.rank, big: s.codeforces.rating, note: `peak ${s.codeforces.max}`, href: site.links.codeforces },
                    { name: "LeetCode", tier: "Knight", big: s.leetcode.rating, note: `top ${s.leetcode.topPercent}%${s.leetcode.solved ? ` · ${s.leetcode.solved} solved` : ""}`, href: site.links.leetcode },
                    { name: "CodeChef", tier: `${s.codechef.stars}★`, big: s.codechef.rating, note: "rated contests", href: site.links.codechef },
                  ].map((c) => (
                    <div key={c.name} className="border-t border-[var(--rule)] pt-4">
                      <dt className="mono faint flex justify-between">
                        <a href={c.href} target="_blank" rel="noreferrer" className="hover:text-[var(--ink)]" data-tick>
                          {c.name} ↗
                        </a>
                        <span>{c.tier}</span>
                      </dt>
                      <dd className="m-0 mt-2 flex items-baseline gap-4">
                        <span className="display tnum text-[2.8rem] leading-none" style={{ letterSpacing: "-0.03em" }}>
                          {c.big}
                        </span>
                        <span className="muted text-[0.9rem]">{c.note}</span>
                      </dd>
                    </div>
                  ))}
                </dl>

                <div>
                  <p className="mono faint mb-3">Codeforces rating, every contest</p>
                  <RatingChart history={s.codeforces.history} handle={s.codeforces.handle} />
                </div>
              </div>

              <p className="muted mt-10 max-w-[44rem] text-[0.95rem]">
                Also: TCS CodeVita Round 2 rank 895 of 20K · Meta Hacker Cup rank 1531 · Codeforces and LeetCode shown above are fetched live; CodeChef is a snapshot.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

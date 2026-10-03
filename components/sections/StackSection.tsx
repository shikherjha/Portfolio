import SectionHead from "../SectionHead";
import { stack } from "@/lib/content";

export default function StackSection() {
  return (
    <section id="stack" data-section="stack" className="section">
      <div className="wrap">
        <SectionHead index="06" label="Stack" title={<>Tools, <em>with receipts.</em></>} />
        <div className="cols">
          <div className="body">
            <p className="muted reveal mb-12 max-w-[36rem]">
              Where a tool has a name beside it, that’s where I’ve used it in anger. Where it doesn’t, it’s something I’m comfortable picking up — not something I’ll claim.
            </p>
            <div className="grid gap-x-12 gap-y-14 min-[760px]:grid-cols-2">
              {stack.map((g) => (
                <div key={g.group} className="reveal">
                  <h3 className="mono faint mb-4">{g.group}</h3>
                  <ul role="list" className="m-0 list-none p-0">
                    {g.items.map((i) => (
                      <li key={i.name} className="flex items-baseline justify-between gap-6 border-t border-[var(--rule)] py-[11px] text-[0.97rem]">
                        <span>{i.name}</span>
                        {i.used ? <span className="mono faint text-right">{i.used}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

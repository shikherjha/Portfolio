import SectionHead from "../SectionHead";
import { log } from "@/lib/content";

export default function LogSection() {
  return (
    <section id="log" data-section="log" className="section">
      <div className="wrap">
        <SectionHead index="04" label="Log" title={<>A changelog, <em>newest first.</em></>} />
        <div className="cols">
          <div className="body">
            {log.map((e) => (
              <div key={e.org + e.when} className="row reveal min-[900px]:grid-cols-12">
                <p className="mono tnum min-[900px]:col-span-3">{e.when}</p>
                <div className="min-[900px]:col-span-4">
                  <p className="flex items-center gap-3 text-[1.15rem] font-medium">
                    <span className="dot" data-s={e.state === "idle" ? "idle" : "ok"} aria-hidden="true" />
                    {e.org}
                  </p>
                  <p className="mono faint mt-2">
                    {e.role}
                    {e.place ? ` · ${e.place}` : ""}
                  </p>
                </div>
                <p className="muted min-[900px]:col-span-5">{e.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

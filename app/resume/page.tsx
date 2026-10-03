import type { Metadata } from "next";
import { resume as r } from "@/lib/resume";

export const metadata: Metadata = {
  title: "Résumé",
  description: "Shikher Jha — résumé. Founding engineer at Samora (YC W26), founder of StoreOS, incoming SDE at Amazon.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <div className="resume-screen pb-24 pt-[calc(var(--nav-h)+40px)]">
      <div className="no-print wrap mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="mono faint">Always current — generated from the same data as the site.</p>
        <div className="flex gap-3">
          <a href="/Shikher-Jha-Resume.pdf" className="btn btn-solid" download>
            Download PDF ↓
          </a>
        </div>
      </div>

      <article className="resume-paper" aria-label="Résumé">
        <header className="rs-head">
          <h1>{r.name}</h1>
          <p className="rs-sub">{r.headline}</p>
          <p className="rs-contact">{r.contact.join("  ·  ")}</p>
        </header>

        <p className="rs-summary">{r.summary}</p>

        <h2>Experience</h2>
        {r.experience.map((e) => (
          <section key={e.org} className="rs-block">
            <div className="rs-line">
              <span>
                <strong>{e.org}</strong> — {e.role}
                {e.place ? `, ${e.place}` : ""}
              </span>
              <span className="rs-when">{e.when}</span>
            </div>
            <ul>
              {e.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
        ))}

        <h2>Projects</h2>
        {r.projects.map((p) => (
          <section key={p.name} className="rs-block">
            <div className="rs-line">
              <span>
                <strong>{p.name}</strong> <span className="rs-stack">({p.stack})</span>
              </span>
              <span className="rs-when">{p.link}</span>
            </div>
            <ul>
              {p.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
        ))}

        <h2>Skills</h2>
        <dl className="rs-skills">
          {r.skills.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        <h2>Achievements</h2>
        <ul>
          {r.achievements.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>

        <h2>Education</h2>
        <div className="rs-line">
          <span>
            <strong>{r.education.school}</strong> — {r.education.degree}
          </span>
          <span className="rs-when">{r.education.when}</span>
        </div>
      </article>
    </div>
  );
}

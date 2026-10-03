import Link from "next/link";
import SoundToggle from "./SoundToggle";
import ThemeToggle from "./ThemeToggle";

const links = [
  ["work", "Work"],
  ["pattern", "Pattern"],
  ["log", "Log"],
  ["proof", "Proof"],
  ["contact", "Contact"],
] as const;

export default function Nav() {
  return (
    <header className="nav no-print">
      <div className="wrap flex h-full items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label="Shikher Jha — home">
          <span className="dot" data-live aria-hidden="true" />
          <span translate="no" className="display whitespace-nowrap text-[1.25rem] min-[420px]:text-[1.35rem]" style={{ letterSpacing: "-0.02em", lineHeight: 1 }}>
            Shikher Jha
          </span>
        </Link>

        <nav aria-label="Sections" className="mono hidden items-center gap-7 min-[900px]:flex">
          {links.map(([id, label]) => (
            <Link key={id} href={`/#${id}`} data-id={id} className="nav-link">
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/resume" className="pill mono hidden min-[560px]:inline-flex" style={{ padding: "0 14px" }}>
            Résumé
          </Link>
          <SoundToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

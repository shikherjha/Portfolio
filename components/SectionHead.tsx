export default function SectionHead({ index, label, title }: { index: string; label: string; title: React.ReactNode }) {
  return (
    <div className="section-head">
      <p className="mono section-index">
        <span className="tnum">{index}</span>
        <span className="inline-block h-px w-8 bg-[var(--rule-2)]" aria-hidden="true" />
        {label}
      </p>
      <h2 className="display section-title reveal">{title}</h2>
    </div>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pt-24">
      <p className="mono faint flex items-center gap-3">
        <span className="dot" data-s="drift" aria-hidden="true" /> 404 · drifted
      </p>
      <h1 className="display mt-6" style={{ fontSize: "clamp(3.4rem, 11vw, 9rem)" }}>
        This page is <em>out of spec.</em>
      </h1>
      <p className="muted mt-8 max-w-[30rem]">Nothing lives at this address. The control loop would put it back, but there’s nothing to put back.</p>
      <div className="mt-10">
        <Link href="/" className="btn btn-solid">
          Reconcile and go home
        </Link>
      </div>
    </section>
  );
}

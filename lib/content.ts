/**
 * Single source of truth. The home page, case studies, printable résumé, share
 * cards and JSON-LD all read from here, change a line once, it changes everywhere.
 *
 * Lines tagged VERIFY are claims I could not confirm from the CV or code and that
 * the owner should confirm before this goes in front of an investor.
 */

export const site = {
  name: "Shikher Jha",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: "Shikher Jha | Software that keeps its promises",
  description:
    "Founding engineer at Samora (YC W26), founder of StoreOS, joining Amazon. I build the orchestrators, control planes and state machines that let products keep working when the real world doesn't.",
  email: "jhashikher@gmail.com",
  location: "India",
  links: {
    github: "https://github.com/shikherjha",
    linkedin: "https://www.linkedin.com/in/shikher-jha-1b9853292/",
    codeforces: "https://codeforces.com/profile/jhashikher",
    leetcode: "https://leetcode.com/u/jhashikher/",
    codechef: "https://www.codechef.com/users/jha_sahab_19",
    storeos: "https://storeos.in",
    samora: "https://samora.ai",
    signal: "https://getsig.in",
  },
} as const;

export const hero = {
  eyebrow: "Shikher Jha · Systems and product engineer",
  headline: ["Software that", "keeps its", "promises."],
  lede: "I’m a founding engineer at Samora (YC W26), the founder of StoreOS, and I’m joining Amazon. I build the unglamorous machinery (orchestrators, control planes, state machines) that lets a product keep working when the real world doesn’t.",
  legend: "Every dot is a resource. Move through the field and it drifts out of spec; the control loop sweeps across and reconciles it. Turn sound on to hear it play.",
};

export type Now = {
  org: string;
  href?: string;
  /** shown as the visible link text */
  host?: string;
  role: string;
  note: string;
  state: "ok" | "drift" | "idle";
  stateLabel: string;
};

export const now: Now[] = [
  {
    org: "Samora",
    href: "https://samora.ai",
    host: "samora.ai",
    role: "Founding engineer · YC W26",
    note: "Voice-AI platform where human operators can step into any call. I work on the hand-off layer, the reliability of live calls and the observability underneath.",
    state: "ok",
    stateLabel: "Shipping",
  },
  {
    org: "StoreOS",
    href: "https://storeos.in",
    host: "storeos.in",
    role: "Founder",
    note: "The agentic operating system for ecommerce. AI proposes changes to a real store; people approve, apply and undo them. Building it alongside the day job.",
    state: "ok",
    stateLabel: "In private beta",
  },
  {
    org: "Amazon",
    role: "Incoming SDE",
    note: "Joining as a software development engineer. Until then: keep learning how systems behave at the scale I haven’t operated yet.",
    state: "idle",
    stateLabel: "Starting soon",
  },
];

// ── The pattern ─────────────────────────────────────────────────────────────

export const pattern = {
  title: "Same problem, different clothes.",
  intro:
    "Almost everything I’ve built is one question in disguise: how does a system find its way back to the state it promised, after the world changed underneath it? The answers rhyme.",
  principles: [
    {
      n: "01",
      rule: "State is a claim, not a fact.",
      body: "Observe what is actually there, diff it against what should be, act on the difference, then do it again. Loops beat scripts.",
      proof: [
        { where: "StoreOS", what: "Operators reconcile every tenant store toward its desired state: 10+ parallel provisions at >99% success with zero orphaned resources." },
        { where: "Samora", what: "Reaper and reconciliation logic recovers stale jobs, abandoned sessions and half-finished workflows." },
      ],
    },
    {
      n: "02",
      rule: "Every write can be retried.",
      body: "Networks drop, workers die, users double-click. If a second attempt can do damage, the design isn’t finished.",
      proof: [
        { where: "Samora", what: "Idempotent state transitions across the Temporal-based human-layer orchestration." },
        { where: "StoreOS", what: "Every mutation carries an idempotency key and moves through a typed state machine." }, // VERIFY wording
      ],
    },
    {
      n: "03",
      rule: "Humans are part of the system.",
      body: "The interesting failures are at the seam between software and a person. Design the hand-off, not just the happy path.",
      proof: [
        { where: "Samora", what: "Operator takeover and handback mid-call, with a reaper that recovers hand-offs nobody answered." },
        { where: "StoreOS", what: "Agents only propose. A person previews, approves and applies, and can always undo." },
      ],
    },
    {
      n: "04",
      rule: "If you can’t see it, it isn’t running.",
      body: "Observability is a feature of the first version, not a cleanup task for the third.",
      proof: [
        { where: "Samora", what: "Service-wide tracing and alerting across Lambda, ECS and databases; one call ID joins logs and traces end to end." },
        { where: "Tealbox", what: "Structured pipelines and alerts that took manual toil down by 90%." },
      ],
    },
  ],
};

// ── Work ────────────────────────────────────────────────────────────────────

export type Project = {
  slug: string;
  name: string;
  kind: string;
  period: string;
  role: string;
  /** one line for the index */
  line: string;
  stack: string[];
  /** a number or two that would survive an investor asking "meaning what?" */
  facts: { k: string; v: string }[];
  /** case-study page exists */
  caseStudy: boolean;
  links?: { label: string; href: string }[];
  /** short bullets for rows without a case-study page */
  bullets?: string[];
};

export const projects: Project[] = [
  {
    slug: "samora",
    name: "Samora",
    kind: "Voice AI infrastructure",
    period: "2026 to now",
    role: "Founding engineer",
    line: "Omnichannel voice-AI platform with human operators in the loop. I own the hand-off layer, live-call reliability and the observability beneath it.",
    stack: ["Go", "Python", "Temporal", "LiveKit", "SIP/WebRTC", "AWS", "Datadog"],
    facts: [
      { k: "Channels", v: "Voice · SMS · WhatsApp · Email · Web chat" },
      { k: "Orchestration", v: "Temporal, idempotent transitions" },
    ],
    caseStudy: true,
    links: [{ label: "samora.ai", href: "https://samora.ai" }],
  },
  {
    slug: "storeos",
    name: "StoreOS",
    kind: "Agentic ecommerce OS",
    period: "2026 to now",
    role: "Founder",
    line: "The agentic operating system for ecommerce: AI proposes changes to a live store; a person previews, approves and applies it, and can undo it.",
    stack: ["Go", "Postgres RLS", "Kubernetes", "Temporal", "Next.js", "Medusa"],
    facts: [
      { k: "Tenancy", v: "Database-enforced, fails closed" },
      { k: "Prototype", v: "10+ parallel provisions · >99% · 0 orphans" },
    ],
    caseStudy: true,
    links: [{ label: "storeos.in", href: "https://storeos.in" }],
  },
  {
    slug: "signal",
    name: "Signal",
    kind: "High-signal job discovery",
    period: "2026",
    role: "Co-builder",
    line: "Turns 50–70 daily unstructured hiring signals into schema-validated jobs and ranks them against your résumé.",
    stack: ["Go", "FastAPI", "React", "pgvector", "Redis", "RabbitMQ"],
    facts: [
      { k: "Users", v: "100+ concurrent" },
      { k: "Feed latency", v: "≈60% lower" },
    ],
    caseStudy: true,
    links: [{ label: "getsig.in", href: "https://getsig.in" }],
  },
  {
    slug: "relay",
    name: "Relay",
    kind: "AI returns & recommerce",
    period: "2026",
    role: "Architect",
    line: "Routes returned products to their best second life across seven channels: value, carbon, demand and chain-of-custody in one decision engine.",
    stack: ["Go", "FastAPI", "Bedrock", "pgvector", "Celery", "Polygon"],
    facts: [
      { k: "Disposition channels", v: "7" },
      { k: "Matching", v: "Retrieve → rerank, HNSW" },
    ],
    caseStudy: true,
    links: [
      { label: "relay-api", href: "https://github.com/shikherjha/relay-api" },
      { label: "relay-engine", href: "https://github.com/shikherjha/relay-engine" },
    ],
  },
  {
    slug: "auric",
    name: "Auric AI",
    kind: "Geospatial ML pipeline",
    period: "May to Jul 2026",
    role: "SDE intern",
    line: "Owned the loop from satellite imagery to annotation to model to results.",
    stack: ["FastAPI", "Rasterio", "CVAT", "MongoDB"],
    facts: [],
    caseStudy: false,
    bullets: [
      "FastAPI data services that expose TIFF imagery, CVAT annotations, model outputs and correctly mapped metadata.",
      "A hybrid automated + manual QC engine on the CVAT developer APIs, with layered rule checks and reviewer workflows.",
      "Rasterio pipelines for re-rendering, four-band conversion, resampling and tiling; deployed end to end.",
      "Promoted QC-approved annotations into CV training sets and mapped inference back to source imagery.",
    ],
  },
  {
    slug: "tealbox",
    name: "Tealbox Digital",
    kind: "Backend & automation",
    period: "May to Sep 2025",
    role: "Backend & automation engineer",
    line: "Production FastAPI backend and Slack-native AI automations.",
    stack: ["FastAPI", "Redis", "PostgreSQL", "n8n", "LangGraph", "Playwright"],
    facts: [
      { k: "Manual toil", v: "−90%" },
      { k: "Analyst effort", v: "−80%" },
    ],
    caseStudy: false,
    bullets: [
      "REST APIs, webhooks, Redis-backed async pipelines and Dockerised services on Railway and GCP.",
      "Slack-native automations: analytics, competitor intelligence and landing-page optimisation with LLM agents and vector retrieval.",
    ],
  },
  {
    slug: "axon",
    name: "AxonAI",
    kind: "Adaptive education system",
    period: "2025",
    role: "Architect",
    line: "Five LangGraph agents (Tutor, Planner, Evaluator, Memory, Wellbeing) behind one adaptive learning loop.",
    stack: ["LangGraph", "FastAPI", "Pinecone", "React", "AWS"],
    facts: [
      { k: "Uptime", v: "99.9%" },
      { k: "UI latency", v: "−40%" },
    ],
    caseStudy: false,
    links: [{ label: "Live", href: "https://axon-ai-frontend.vercel.app/" }],
    bullets: [
      "Persistent cross-session memory on Pinecone plus relational storage for pathway-aware reasoning.",
      "Optimised RAG, caching and state management to cut UI latency by 40%.",
    ],
  },
];

export const alsoBuilt = [
  { name: "AirShare", note: "Real-time airport ride pooling: greedy-insertion matching under seat, luggage and detour limits.", href: "https://github.com/shikherjha/AirShare" },
  { name: "Ledger-Flow", note: "Referral rewards on an immutable ledger; rules are declarative, reversals are first-class.", href: "https://github.com/shikherjha/Ledger-Flow" },
  { name: "Multi-time-frame trading", note: "A live bot that is the backtester on rolling data. Parity over signal hype.", href: "https://github.com/shikherjha/Multi-time-frame-trading" },
  { name: "Async ingestion pipeline", note: "Multi-user LLM ingestion with validation and fault tolerance.", href: "https://github.com/shikherjha/Async-Ingestion-Pipeline" },
  { name: "Host integrity client", note: "Windows research prototype scoring VM and remote-access evasion.", href: "https://github.com/shikherjha/Host-Integrity-Verification-Client" },
];

// ── Log (experience as a changelog) ─────────────────────────────────────────

export type LogEntry = {
  when: string;
  org: string;
  role: string;
  place?: string;
  body: string;
  state: "ok" | "drift" | "idle";
};

export const log: LogEntry[] = [
  { when: "Upcoming", org: "Amazon", role: "Software Development Engineer", body: "Incoming.", state: "idle" },
  {
    when: "2026 to now",
    org: "Samora AI (YC W26)",
    role: "Founding engineer",
    place: "Bengaluru",
    body: "Human-in-the-loop layer, live-call reliability and observability for an omnichannel voice-AI platform.",
    state: "ok",
  },
  {
    when: "2026 to now",
    org: "StoreOS",
    role: "Founder",
    place: "storeos.in",
    body: "Agentic operating system for ecommerce. Go core, tenant isolation in the database, agents on Temporal.",
    state: "ok",
  },
  {
    when: "May to Jul 2026",
    org: "Auric AI",
    role: "Software Development Engineer Intern",
    place: "Remote",
    body: "Owned the geospatial annotation → model → results pipeline end to end.",
    state: "idle",
  },
  {
    when: "May to Sep 2025",
    org: "Tealbox Digital",
    role: "Backend & Automation Engineer Intern",
    place: "Remote",
    body: "Production FastAPI backend and Slack-native AI automations; −90% manual toil.",
    state: "idle",
  },
  {
    when: "2023 to 2027",
    org: "GGSIPU, EDC",
    role: "B.Tech, Computer Science",
    place: "Delhi",
    body: "CGPA 9.01 / 10. Algorithms, operating systems, networks, machine learning, deep learning.",
    state: "idle",
  },
];

// ── Proof ───────────────────────────────────────────────────────────────────

export const achievements = [
  { big: "4th", label: "Amazon HackOn 6.0", sub: "National finalist. 4th of 70,000+ registrants, Top 7 at the finale." },
  { big: "#11", label: "QuadEye Market Data Prediction", sub: "Global rank 11 of 3,000+ participants." },
  { big: "LLM", label: "Snorkel AI", sub: "Technical consultant on LLM benchmarking CLI tooling." },
  { big: "E-olymp", label: "Problem curator", sub: "Writing and vetting competitive-programming problems." },
];

/** Snapshot used when a live API is unreachable at build/revalidate time. */
export const statsFallback = {
  asOf: "2026-09-14",
  codeforces: { rating: 1609, max: 1609, rank: "Expert", handle: "jhashikher", history: [] as { t: number; r: number }[] },
  leetcode: { rating: 2000, topPercent: 3, solved: 0 },
  codechef: { stars: 4, rating: 1846, handle: "jha_sahab_19" },
};

// ── Stack, with receipts ────────────────────────────────────────────────────

export const stack: { group: string; items: { name: string; used: string }[] }[] = [
  {
    group: "Languages",
    items: [
      { name: "Go", used: "Samora, StoreOS, Relay" },
      { name: "Python", used: "Everything backend & AI" },
      { name: "TypeScript", used: "StoreOS web, Signal" },
      { name: "SQL", used: "Postgres everywhere" },
      { name: "C++", used: "Competitive programming" },
      { name: "Java", used: "" },
      { name: "Shell", used: "" },
    ],
  },
  {
    group: "Orchestration & messaging",
    items: [
      { name: "Temporal", used: "Samora, StoreOS agents" },
      { name: "River", used: "Samora escalations" },
      { name: "Celery + Redis", used: "Relay, Signal" },
      { name: "RabbitMQ", used: "Signal" },
      { name: "Kafka", used: "" },
      { name: "gRPC", used: "" },
      { name: "LiveKit · SIP · WebRTC", used: "Samora voice" },
    ],
  },
  {
    group: "Platform",
    items: [
      { name: "Kubernetes", used: "StoreOS" },
      { name: "Operators (Kopf, kubebuilder)", used: "StoreOS" },
      { name: "Helm", used: "StoreOS" },
      { name: "AWS · ECS · Lambda · EKS", used: "Samora, StoreOS" },
      { name: "GCP", used: "StoreOS prototype, Tealbox" },
      { name: "Docker", used: "Everywhere" },
      { name: "OpenTofu", used: "StoreOS infra" },
      { name: "CI/CD", used: "GitHub Actions" },
    ],
  },
  {
    group: "Data",
    items: [
      { name: "PostgreSQL · RLS · pgvector", used: "StoreOS, Relay, Signal" },
      { name: "Redis", used: "Signal, Relay, Tealbox" },
      { name: "MongoDB", used: "Auric" },
      { name: "Elasticsearch", used: "" },
      { name: "ClickHouse", used: "" },
      { name: "Pinecone", used: "AxonAI" },
    ],
  },
  {
    group: "AI engineering",
    items: [
      { name: "Agents (Pydantic AI, LangGraph)", used: "StoreOS, AxonAI" },
      { name: "RAG & rerank", used: "Relay, Signal, AxonAI" },
      { name: "LLM-as-judge & evals", used: "Samora" },
      { name: "Embeddings & vector search", used: "Relay (Titan), Signal" },
      { name: "Bedrock", used: "Relay" },
      { name: "BYOK gateways", used: "Signal" },
      { name: "MCP", used: "" },
    ],
  },
  {
    group: "Reliability",
    items: [
      { name: "Datadog", used: "Samora" },
      { name: "OpenTelemetry", used: "Samora, StoreOS" },
      { name: "CloudWatch", used: "Samora" },
      { name: "Prometheus · Grafana", used: "Samora" },
      { name: "Sentry", used: "" },
      { name: "Idempotency & reconciliation", used: "All of the above" },
    ],
  },
  {
    group: "Product surface",
    items: [
      { name: "Next.js · React", used: "StoreOS, this site" },
      { name: "Tailwind", used: "All front-ends" },
      { name: "Medusa", used: "StoreOS storefronts" },
      { name: "Playwright · Selenium", used: "Tealbox" },
      { name: "n8n", used: "Tealbox" },
    ],
  },
];

// ── How this page is built ──────────────────────────────────────────────────

export const build = {
  title: "The site is also a spec.",
  intro:
    "A portfolio is the one product where you can’t blame the roadmap. So this one is built the way I’d want a production surface built.",
  facts: [
    { k: "Rendered on the server", v: "The HTML you received already contains every word on this page. JavaScript adds the lattice and the sound, nothing else." },
    { k: "One canvas, one lazy engine", v: "A single client canvas that sleeps when off-screen. The audio engine is a separate chunk that doesn’t download until you press play, and never touches React." },
    { k: "Live data without client fetches", v: "The rating chart is fetched on the server, cached for a day, and drawn as SVG with no chart library. If the API is down, it renders a dated snapshot instead of an empty box." },
    { k: "One source of truth", v: "This page, the case studies, the printable résumé, the share cards and the structured data all read one typed content file." },
    { k: "Calm by default", v: "Sound is opt-in. Reduced-motion is respected. It works without JavaScript. Every control is keyboard reachable." },
  ],
  /** measured on the production build, 2026-10-03; re-measure before quoting elsewhere */
  measured: {
    date: "2026-10-03",
    rows: [
      { k: "Lighthouse · mobile · throttled", v: "Performance 96 · Accessibility 100 · Best practices 100 · SEO 100" },
      { k: "Stability", v: "Layout shift 0 · Total blocking time 0 ms" },
      { k: "Smoothness", v: "Steady 60 fps, p99 frame 18.6 ms, no long tasks, under sustained pointer input with sound running" },
      { k: "Payload (gzip)", v: "HTML 36 KB · first-load JS 178 KB (React + Next runtime) · fonts 106 KB · audio engine 2.6 KB, only after you press play" },
    ],
  },
};

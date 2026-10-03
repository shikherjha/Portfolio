import type { DiagramSpec } from "@/components/Diagram";

/**
 * Case studies. Written to be read by an engineer or an investor in about three
 * minutes: the problem, the shape of the system, the decisions that cost something,
 * and one thing that went wrong.
 *
 * VERIFY tags mark reasoning I inferred from the code or CV rather than from a source
 * that states the rationale outright. They should be confirmed or edited in your voice.
 */

export type CaseStudy = {
  slug: string;
  title: string;
  /** one sentence under the title */
  thesis: string;
  summary: string;
  role: string;
  period: string;
  numbers: { k: string; v: string }[];
  problem: string[];
  architecture: { intro: string; diagram: DiagramSpec; notes: { t: string; d: string }[] };
  decisions: { title: string; body: string; cost: string }[];
  story: { title: string; body: string };
  stack: string[];
  links: { label: string; href: string }[];
};

export const caseStudies: CaseStudy[] = [
  // ───────────────────────────────────────────────────────────── SAMORA
  {
    slug: "samora",
    title: "Samora",
    thesis: "A voice agent has to know when to hand the phone to a person — and survive the hand-off.",
    summary:
      "Samora (YC W26) runs AI voice agents for businesses across voice, SMS, WhatsApp, email and web chat, and keeps a human operator one click from any conversation. I’m on the early engineering team, working on the layer where software hands a customer to a person — takeover, handback, escalation — and on the reliability and observability that make live calls dependable.",
    role: "Founding engineer",
    period: "2026 — now",
    numbers: [
      { k: "Channels", v: "5 — voice, SMS, WhatsApp, email, web chat" },
      { k: "Voice transports", v: "SIP · WebRTC · LiveKit" },
      { k: "Long-running work", v: "Temporal, idempotent transitions" },
      { k: "Platform scale", v: "1M+ calls, per samora.ai" }, // VERIFY: Samora's own public claim, attribute or drop
    ],
    problem: [
      "An AI agent can handle the easy bulk of calls. The remainder is where a business needs a person — and where naive systems fall apart: the caller is on hold, the operator is mid-call elsewhere, the offer rings out, the transfer leg drops, and nobody knows.",
      "The job is to make “a person steps in” a first-class state of the system, with the same guarantees as everything else: it can be retried, recovered, observed and audited.",
    ],
    architecture: {
      intro: "A simplified view of the parts I work in. Dashed borders are the recovery paths — they matter more than the happy path.",
      diagram: {
        h: 440,
        nodes: [
          { id: "caller", x: 95, y: 85, label: "Caller", sub: "SIP · WebRTC" },
          { id: "voice", x: 345, y: 85, label: "Voice agent", sub: "LiveKit · Python" },
          { id: "queue", x: 595, y: 85, label: "Escalation queue", sub: "River · Postgres" },
          { id: "op", x: 845, y: 85, label: "Operator", sub: "browser · phone" },
          { id: "post", x: 95, y: 225, label: "Post-call", sub: "Lambda · LLM evaluator" },
          { id: "temporal", x: 345, y: 225, label: "Sequences", sub: "Temporal workflows" },
          { id: "reaper", x: 595, y: 225, label: "Reaper", sub: "recovers stale offers", tone: "ok", dashed: true },
          { id: "obs", x: 500, y: 370, w: 830, h: 60, label: "Observability: one call ID across logs and traces", sub: "Datadog · OpenTelemetry · CloudWatch", tone: "ok" },
        ],
        edges: [
          { from: "caller", to: "voice" },
          { from: "voice", to: "queue", label: "escalate" },
          { from: "queue", to: "op", label: "offer" },
          { from: "reaper", to: "queue", label: "recover", both: true, dashed: true, tone: "ok" },
          { from: "voice", to: "post", label: "hang-up" },
          { from: "temporal", to: "voice", label: "dial" },
        ],
      },
      notes: [
        { t: "Hand-off is a state machine", d: "offer → ring → accept or time out → takeover → handback. Every transition is idempotent, so a retry or a duplicate webhook can’t assign one call twice." },
        { t: "Escalations ride a Postgres-backed queue", d: "A ring-timeout reaper recovers offers nobody answered. Lost isn’t a possible outcome, only late." },
        { t: "Long-lived work lives in Temporal", d: "Contact sequences run as durable workflows, with reconciliation logic that revives stale jobs, abandoned sessions and half-finished runs." },
        { t: "One identifier joins everything", d: "A single call ID threads through Go services, the Python voice worker and the serverless fleet, so a bad call can be followed from first ring to last log line." }, // VERIFY: fleet size not stated
      ],
    },
    decisions: [
      {
        title: "Recover, don’t prevent.",
        body: "A hand-off crosses a phone network, a browser tab and a human. Something will be lost. Rather than chase a protocol that can’t lose a message, I built a reaper that makes losing one cheap: find the stale offer, re-offer or release it, idempotently.",
        cost: "A stuck call can take one reaper interval to heal. In exchange, nothing stays stuck.", // VERIFY
      },
      {
        title: "Make the teardown order explicit.",
        body: "On hang-up, recordings and transcripts raced against media teardown. The fix wasn’t a retry; it was ordering — let egress settle, drain the transcript, then finalise artifacts durably.",
        cost: "A slightly longer tail on every call, in exchange for never losing the last sentence.", // VERIFY
      },
      {
        title: "Evidence, or it didn’t happen.",
        body: "The post-call evaluator is an LLM, so it’s held to a rule: every answer must cite the exact transcript segment behind it, and results are published as idempotent, typed records.",
        cost: "Fewer clever answers, much easier audits.", // VERIFY
      },
    ],
    story: {
      title: "One day, a run of reliability fixes.",
      body: "Calls were occasionally finishing without their final transcript, or losing a transfer leg mid-hand-off. In a single day I shipped the teardown-path fixes together: durable call-artifact finalisation, egress settling before media teardown, transcript draining, and recovery of lost transfer legs. The common thread was ordering, not retries — and the lasting habit is to instrument the path end to end before changing it.", // VERIFY narrative framing
    },
    stack: ["Go", "Python", "Temporal", "LiveKit", "SIP/WebRTC", "Postgres", "River", "AWS ECS & Lambda", "Datadog", "OpenTelemetry"],
    links: [{ label: "samora.ai", href: "https://samora.ai" }],
  },

  // ───────────────────────────────────────────────────────────── STOREOS
  {
    slug: "storeos",
    title: "StoreOS",
    thesis: "AI that edits a real store — without ever being allowed to break it.",
    summary:
      "StoreOS is the agentic operating system for ecommerce. A merchant says what to change; agents propose it; the merchant previews, approves and applies it — and can undo it. It also designs the storefront, keeps it online and migrates stores in. I’m building it as a founder, alongside the day job, and it’s in private beta.",
    role: "Founder",
    period: "2026 — now",
    numbers: [
      { k: "Prototype", v: "10+ parallel provisions" },
      { k: "Success rate", v: ">99%, zero orphaned resources" },
      { k: "Tenant isolation", v: "Enforced in Postgres, fails closed" },
      { k: "Status", v: "Private beta" },
    ],
    problem: [
      "Small merchants can’t afford an agency and shouldn’t trust a chatbot with a live, revenue-bearing store. The product problem is trust: an agent that can change checkout is a liability; an agent that can only propose is a colleague.",
      "The engineering problem follows from it: every action must be previewable, reversible, attributable and safe to retry — and tenants must never see each other, even when a developer makes a mistake.",
    ],
    architecture: {
      intro: "The core is deliberately boring: one door, one ledger, one place where tenancy is enforced. The agents live outside it and can only knock.",
      diagram: {
        h: 440,
        nodes: [
          { id: "merchant", x: 95, y: 85, label: "Merchant", sub: "cockpit · chat · voice" },
          { id: "core", x: 345, y: 85, label: "Core API", sub: "Go · the only door", tone: "ok" },
          { id: "cs", x: 595, y: 85, label: "ChangeSets", sub: "propose → apply → undo" },
          { id: "store", x: 845, y: 85, label: "Store", sub: "Medusa · own namespace" },
          { id: "agents", x: 345, y: 225, label: "Agent plane", sub: "Pydantic AI · Temporal" },
          { id: "pg", x: 595, y: 225, label: "Postgres", sub: "row-level security" },
          { id: "ctl", x: 845, y: 225, label: "Controller", sub: "reconciles each store", tone: "ok", dashed: true },
          { id: "lock", x: 720, y: 370, w: 440, h: 56, label: "Locked to agents: cart · checkout · payment", tone: "drift", dashed: true },
        ],
        edges: [
          { from: "merchant", to: "core" },
          { from: "core", to: "cs", label: "typed" },
          { from: "cs", to: "store", label: "apply" },
          { from: "agents", to: "core", label: "propose only" },
          { from: "cs", to: "pg", label: "fail closed" },
          { from: "ctl", to: "store", label: "reconcile", dashed: true, tone: "ok" },
          { from: "agents", to: "lock", label: "never", dashed: true, tone: "drift" },
        ],
      },
      notes: [
        { t: "The only door", d: "Every client and every agent goes through one Go API. Mutations are typed capabilities that produce a ChangeSet, and carry an idempotency key." },
        { t: "ChangeSets are a state machine", d: "Propose, preview, approve, apply, undo — with risk classes, an audit ledger and an outbox. The riskiest class always needs a person." }, // VERIFY: wording of risk classes
        { t: "Tenancy is a database wall", d: "Forced row-level security on the workspace. A missing tenant returns zero rows, not everyone’s." },
        { t: "A namespace per store", d: "Each store runs its own Medusa and database in its own Kubernetes namespace; a controller reconciles every store toward its desired release." },
        { t: "Agents on a durable workflow engine", d: "One Temporal workflow per conversation: parallel design directions, then a build-and-review loop before a merchant sees anything." }, // VERIFY
      ],
    },
    decisions: [
      {
        title: "The database is the wall.",
        body: "Tenancy enforced with row-level security means an application bug leaks nothing. A forgotten WHERE clause stops being a security incident.",
        cost: "Every query path pays the policy tax and migrations are fussier.", // VERIFY
      },
      {
        title: "Agents propose; people dispose.",
        body: "Every agent action is a ChangeSet that can be previewed, approved, applied and undone. It’s slower than letting the model just act — and it’s the only version a merchant will switch on.",
        cost: "Latency on the happy path, in exchange for trust.", // VERIFY
      },
      {
        title: "Lock the money paths.",
        body: "Cart, checkout and payment code are off-limits to agents entirely, however the request is phrased. The blast radius of any model mistake is bounded by construction, not by prompt.",
        cost: "Some customisations need a human. That’s the point.", // VERIFY
      },
      {
        title: "Replace the operator, not the idea.",
        body: "The prototype ran on a Python Kopf operator. Production needed stricter guarantees, so a Go controller is replacing it. The reconciliation model carried over untouched; only the implementation changed.",
        cost: "A rewrite — paid for once, with the design already proven.",
      },
    ],
    story: {
      title: "Cleanup is the product.",
      body: "StoreOS began as a provisioning prototype in April 2026: Kopf, Helm, Medusa and WooCommerce on a small k3s cluster, creating isolated stores on demand. Getting to 10+ parallel provisions at over 99% success with zero orphaned resources taught me that the create path is the easy half — the delete-and-recover path is where trust lives. That lesson became the spine of the rewrite.",
    },
    stack: ["Go", "Postgres 16 (RLS)", "Kubernetes", "Helm", "Temporal", "Pydantic AI", "Next.js", "Medusa", "AWS EKS"],
    links: [
      { label: "storeos.in", href: "https://storeos.in" },
      { label: "Prototype on GitHub", href: "https://github.com/shikherjha/Multi-tenant-provision-store" },
    ],
  },

  // ───────────────────────────────────────────────────────────── SIGNAL
  {
    slug: "signal",
    title: "Signal",
    thesis: "Most good jobs are never posted where you’d look. Signal finds them and keeps the feed quiet.",
    summary:
      "Signal turns 50–70 unstructured hiring signals a day — screenshots, pasted text, links — into schema-validated jobs, then ranks them against your résumé. It serves 100+ concurrent users and is live at getsig.in.",
    role: "Co-builder",
    period: "2026",
    numbers: [
      { k: "Daily intake", v: "50–70 signals → validated jobs" },
      { k: "Concurrency", v: "100+ users" },
      { k: "Feed latency", v: "≈60% lower" },
      { k: "Live", v: "getsig.in" },
    ],
    problem: [
      "Real openings are scattered across screenshots, group chats and posts that expire in days. Job boards are noisy and stale. The interesting part is that the input is messy and the output has to be trustworthy.",
      "So the system has two jobs that pull against each other: be generous in what it ingests, and strict in what it publishes.",
    ],
    architecture: {
      intro: "A pipeline with a gate in the middle: probabilistic on the left, deterministic on the right.",
      diagram: {
        h: 440,
        nodes: [
          { id: "src", x: 95, y: 85, label: "Signals", sub: "screenshots · links" },
          { id: "ext", x: 345, y: 85, label: "Extraction", sub: "OCR · LLM" },
          { id: "gate", x: 595, y: 85, label: "Schema gate", sub: "validate or bounce", tone: "ok" },
          { id: "pg", x: 845, y: 85, label: "Postgres", sub: "jobs · pgvector" },
          { id: "work", x: 95, y: 225, label: "Workers", sub: "Celery · RabbitMQ" },
          { id: "byok", x: 345, y: 225, label: "BYOK gateway", sub: "5 model providers" },
          { id: "rank", x: 595, y: 225, label: "Rankings", sub: "materialised per user" },
          { id: "api", x: 845, y: 225, label: "Feed API", sub: "Go · FastAPI · Redis" },
          { id: "web", x: 595, y: 360, label: "Web app", sub: "React · TypeScript" },
          { id: "ext2", x: 845, y: 360, label: "Extension", sub: "autofill · Easy Apply" },
        ],
        edges: [
          { from: "src", to: "ext" },
          { from: "ext", to: "gate" },
          { from: "gate", to: "pg", label: "valid" },
          { from: "work", to: "ext" },
          { from: "byok", to: "ext" },
          { from: "pg", to: "rank", label: "embed" },
          { from: "rank", to: "api" },
          { from: "api", to: "web" },
          { from: "api", to: "ext2" },
        ],
      },
      notes: [
        { t: "Ingestion is asynchronous", d: "Distributed workers do the slow, flaky work off the request path, so a bad screenshot never blocks the feed." },
        { t: "Recommendations are precomputed", d: "Résumé and job embeddings feed materialised rankings, with real-time action signals layered on top. The feed is a read, not a computation." },
        { t: "A bring-your-own-key gateway", d: "One interface over Gemini, Groq, OpenAI, OpenRouter and Anthropic, so users spend their own tokens and the product’s costs stay flat." },
        { t: "The abuse surface is guarded", d: "Encrypted résumé storage, and Cloudflare Turnstile in front of anything a bot would want." },
      ],
    },
    decisions: [
      {
        title: "Schema, or it doesn’t ship.",
        body: "LLM extraction is probabilistic; the feed can’t be. Every signal has to validate against a schema before it becomes a job.",
        cost: "Some real jobs get bounced for review. The feed stays trustworthy.", // VERIFY
      },
      {
        title: "Move work off the request path.",
        body: "Distributed workers and Redis caching take the expensive work out of the read path. That’s where the ≈60% drop in feed latency came from.",
        cost: "More moving parts to run and observe.",
      },
      {
        title: "Let users bring their own key.",
        body: "A BYOK gateway keeps unit economics flat as usage grows and gives users the choice of model.",
        cost: "Five providers’ quirks to keep abstracted.", // VERIFY
      },
    ],
    story: {
      title: "From a quiet internal tool to a product.",
      body: "Signal started as an admin-only ingestion tool. Turning it into something that 100+ people can use at once meant rebuilding the hot path around precomputation and caching, then adding the parts that make a job feed useful rather than merely long: embeddings-based best-match, bookmarks, application tracking, and a browser extension that fills the forms for you.", // VERIFY narrative framing
    },
    stack: ["Go", "FastAPI", "React", "TypeScript", "PostgreSQL + pgvector", "Redis", "RabbitMQ", "Celery"],
    links: [{ label: "getsig.in", href: "https://getsig.in" }],
  },

  // ───────────────────────────────────────────────────────────── RELAY
  {
    slug: "relay",
    title: "Relay",
    thesis: "Every return is a decision. Relay makes the best one — and can prove what happened to the item.",
    summary:
      "Relay is an AI-powered second-life commerce platform. A Go decision engine routes each returned product across seven disposition channels, weighing value, carbon, demand and chain-of-custody; a multimodal model writes a “Condition Passport” for the item; and a hash of that passport is anchored on Polygon.",
    role: "Architect",
    period: "2026",
    numbers: [
      { k: "Disposition channels", v: "7" },
      { k: "Services", v: "API · decision engine · ML" },
      { k: "Matching", v: "Retrieve → rerank, pgvector HNSW" },
      { k: "Chain of custody", v: "SHA-256 passport hashes on Polygon" },
    ],
    problem: [
      "A returned item usually takes the most expensive path by default: back to a warehouse, then maybe a discount. The better answer depends on the item’s condition, who nearby wants it, and what the route costs in carbon.",
      "That’s a decision with several competing objectives, made thousands of times, which is exactly the shape of problem that belongs in a small, fast, testable engine.",
    ],
    architecture: {
      intro: "Three services behind HTTP contracts defined before any logic was written.",
      diagram: {
        h: 440,
        nodes: [
          { id: "ret", x: 95, y: 85, label: "Return request", sub: "checkout · app" },
          { id: "api", x: 345, y: 85, label: "relay-api", sub: "FastAPI · Celery", tone: "ok" },
          { id: "eng", x: 595, y: 85, label: "relay-engine", sub: "Go · scoring · pricing" },
          { id: "chan", x: 845, y: 85, label: "7 channels", sub: "disposition" },
          { id: "bed", x: 95, y: 225, label: "Bedrock", sub: "Condition Passport" },
          { id: "ml", x: 345, y: 225, label: "relay-ml", sub: "grading · embeddings" },
          { id: "pg", x: 595, y: 225, label: "Postgres", sub: "pgvector · HNSW" },
          { id: "chain", x: 595, y: 360, label: "Passport hash", sub: "anchored on Polygon" },
        ],
        edges: [
          { from: "ret", to: "api" },
          { from: "api", to: "eng", label: "score" },
          { from: "eng", to: "chan", label: "route" },
          { from: "api", to: "ml" },
          { from: "ml", to: "bed" },
          { from: "api", to: "pg", label: "match" },
          { from: "api", to: "chain", dashed: true },
        ],
      },
      notes: [
        { t: "Hot math in Go, orchestration in Python", d: "Disposition scoring, rescue pricing and matching run in a stateless Go engine. The FastAPI backend owns returns, persistence and credits, and calls the engine over HTTP." },
        { t: "Retrieve, then rerank", d: "Titan embeddings and pgvector HNSW fetch candidates; a Bedrock reranker and category and size gates order them." },
        { t: "Rescue with decay pricing", d: "Hyperlocal “rescue” offers get a price that decays with time and distance, so an item finds a nearby buyer before it becomes a shipping cost." },
        { t: "Anchor the hash, not the data", d: "Only a SHA-256 hash of the passport goes on-chain. The chain proves the record wasn’t altered without publishing the record." },
      ],
    },
    decisions: [
      {
        title: "Contracts first, UI last.",
        body: "The build order was schema, then endpoint design, then flow, then logic, and the interface last. Three services only stay honest if their contracts are written down before any of them is.",
        cost: "Nothing demoable for a while. Nothing rewritten later.",
      },
      {
        title: "Multi-objective, not a single score.",
        body: "Value, carbon, demand and chain depth are separate inputs with guardrails — so the engine can explain why it chose a channel, not just which.",
        cost: "More parameters to tune and defend.", // VERIFY
      },
      {
        title: "Prevent the return where you can.",
        body: "Checkout-time return prevention and “reverse wishlists” (the Genie) match supply to stated demand before an item ever ships back.",
        cost: "A feature that makes the platform’s own volume smaller — deliberately.", // VERIFY
      },
    ],
    story: {
      title: "A system with seven outcomes.",
      body: "The hardest part wasn’t any single model; it was keeping seven different outcomes comparable. Resale, rescue, donation and the rest each measure “good” differently, so the engine normalises them before it ranks them, and refuses to route anywhere that would burn more carbon than it saves.", // VERIFY narrative framing
    },
    stack: ["Go", "FastAPI", "Celery", "Postgres + pgvector", "Amazon Bedrock", "Redis", "React", "Polygon"],
    links: [
      { label: "relay-api", href: "https://github.com/shikherjha/relay-api" },
      { label: "relay-engine", href: "https://github.com/shikherjha/relay-engine" },
      { label: "relay-ml", href: "https://github.com/shikherjha/relay-ml" },
    ],
  },
];

export const caseBySlug = (slug: string) => caseStudies.find((c) => c.slug === slug);

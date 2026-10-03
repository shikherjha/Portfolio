import { site } from "./content";

/**
 * The résumé is data too. /resume renders it for screen and print; `npm run resume:pdf`
 * turns that same page into public/Shikher-Jha-Resume.pdf. VERIFY items are CV claims
 * I tightened to match the commit history, confirm they still read true to you.
 */
export const resume = {
  name: site.name,
  headline: "Founding Engineer · Samora (YC W26) · Founder, StoreOS · Incoming SDE, Amazon",
  contact: [site.email, "linkedin.com/in/shikher-jha-1b9853292", "github.com/shikherjha", "Delhi / Bengaluru, India"],
  summary:
    "Product engineer who builds the orchestrators, control planes and state machines that let software keep working when the real world doesn’t. Go, Python, Temporal, Kubernetes, Postgres, LLM systems.",
  experience: [
    {
      org: "Samora AI (YC W26)",
      role: "Founding Engineer",
      place: "Bengaluru",
      when: "2026 – Present",
      bullets: [
        "Architect an omnichannel human-in-the-loop platform (voice, SMS, WhatsApp, email, web chat): operator assignment, escalation, takeover and handback.",
        "Designed Temporal-based human-layer orchestration with idempotent transitions and reaper/reconciliation logic that recovers stale jobs, abandoned sessions and partial failures.",
        "Built call forwarding, voicemail detection and retry/fallback handling; hardened the concurrency-bounded dispatcher across SIP, WebRTC and LiveKit voice pipelines.", // VERIFY: CV says "built … a semaphore-based dispatcher"
        "Built a post-call LLM evaluator that cites transcript evidence for every answer and publishes idempotent, typed campaign outcomes.", // VERIFY: CV says "LLM-as-judge disposition engine"
        "Rolled out observability across Lambda, ECS and databases (Datadog, OpenTelemetry, CloudWatch, Prometheus, Grafana); one call ID joins logs and traces.",
      ],
    },
    {
      org: "StoreOS",
      role: "Founder",
      place: "storeos.in",
      when: "2026 – Present",
      bullets: [
        "Building the agentic operating system for ecommerce: Go core API, Postgres row-level-security tenancy, typed ChangeSets (propose, preview, approve, apply, undo), idempotent mutations.",
        "Built the Kubernetes control plane for per-store Medusa deployments (Kopf, now a Go controller); prototype ran 10+ parallel provisions at >99% success, zero orphaned resources.",
        "Designed the agent plane on Temporal (durable per-conversation workflows, build-and-review loop); cart, checkout and payment paths are locked to agents.",
      ],
    },
    {
      org: "Auric AI",
      role: "Software Development Engineer Intern",
      place: "Remote",
      when: "May – Jul 2026",
      bullets: [
        "Owned the geospatial annotation-to-model pipeline: FastAPI data services over TIFF imagery, CVAT annotations and model outputs; hybrid automated/manual QC engine; Rasterio tiling pipelines; QC-approved annotations promoted into CV training sets.",
      ],
    },
    {
      org: "Tealbox Digital",
      role: "Backend & Automation Engineer Intern",
      place: "Remote",
      when: "May – Sep 2025",
      bullets: [
        "Architected a production FastAPI backend (REST, webhooks, Redis async pipelines, PostgreSQL, Docker on Railway/GCP); cut manual toil by 90%.",
        "Built Slack-native AI automations with n8n, LangGraph, Playwright and vector retrieval; cut analyst effort by 80%.",
      ],
    },
  ],
  projects: [
    {
      name: "Signal",
      link: "getsig.in",
      stack: "Go, FastAPI, React/TypeScript, pgvector, Redis, RabbitMQ",
      bullets: [
        "Turns 50–70 daily unstructured hiring signals into schema-validated jobs and ranks them with embeddings; 100+ concurrent users, ≈60% lower feed latency; browser-extension autofill, BYOK gateway across five model providers.",
      ],
    },
    {
      name: "Relay",
      link: "github.com/shikherjha/relay-api",
      stack: "Go, FastAPI, Bedrock, pgvector, Celery, Polygon",
      bullets: [
        "AI returns platform: a Go multi-objective engine routes returns across seven disposition channels; retrieve-then-rerank matching (pgvector HNSW, Bedrock); passport hashes anchored on Polygon.",
      ],
    },
    {
      name: "AxonAI",
      link: "axon-ai-frontend.vercel.app",
      stack: "LangGraph, FastAPI, Pinecone, React, AWS",
      bullets: ["Five-agent adaptive tutoring system (Tutor, Planner, Evaluator, Memory, Wellbeing) with persistent cross-session memory; 99.9% uptime, 40% lower UI latency."],
    },
  ],
  skills: [
    ["Languages", "Go, Python, TypeScript, SQL, C++, Java, Shell"],
    ["Backend & orchestration", "Temporal, River, Celery, RabbitMQ, Kafka, gRPC, FastAPI, LiveKit, SIP/WebRTC"],
    ["Platform", "Kubernetes (Kopf, kubebuilder), Helm, AWS (ECS, Lambda, EKS, Bedrock), GCP, Docker, OpenTofu, CI/CD"],
    ["Data & AI", "PostgreSQL (RLS, pgvector), Redis, MongoDB, Elasticsearch, ClickHouse, Pinecone, RAG, LangGraph, Pydantic AI, LLM-as-judge"],
    ["Reliability", "Datadog, OpenTelemetry, CloudWatch, Prometheus, Grafana, Sentry; idempotency and reconciliation patterns"],
  ] as [string, string][],
  achievements: [
    "Amazon HackOn 6.0 National Finalist: 4th nationally among 70,000+ registrants; Top 7 at the finale.",
    "Competitive programming: LeetCode Knight (2000, top 3%); Codeforces Expert; CodeChef 4★ (1846); TCS CodeVita R2 rank 895/20K; Meta Hacker Cup rank 1531.",
    "Quant / research: Global rank 11/3,000+ in QuadEye Market Data Prediction; technical consultant at Snorkel AI (LLM benchmarking); problem curator at E-olymp.",
  ],
  education: { school: "Guru Gobind Singh Indraprastha University, EDC", degree: "B.Tech, Computer Science · CGPA 9.01 / 10", when: "Aug 2023 – Jun 2027" },
};

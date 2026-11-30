import type { MutableProject, MutableProjectDetail } from "@/lib/cms/types";

export interface GitHubCaseStudyTemplate {
  repoSlug: string;
  fullTitle: string | null;
  category: string;
  summary: string;
  tech: string[];
  github: string;
  liveUrl?: string | null;
  detail: MutableProjectDetail;
}

const EMPTY_EXTRAS = {
  challenges: [] as string[],
  lessons: [] as string[],
  futureScope: [] as string[],
  screenshots: [] as { src: string; alt: string }[],
  reservedSections: [] as { label: string; body: string | null }[],
};

export const GITHUB_CASE_STUDIES: readonly GitHubCaseStudyTemplate[] = [
  {
    repoSlug: "evershop-aws-platform",
    fullTitle: "Evershop AWS Platform — Six-Task AWS Deployment Lab",
    category: "Cloud & DevOps",
    summary:
      "A Terraform-based AWS e-commerce deployment lab using EverShop v2.4.0 and PostgreSQL 15.17, provisioned in AWS Mumbai (ap-south-1) across VPC, RDS, ECS on EC2, ALB, ECR, S3, Lambda, WAFv2, CloudFront, and Auto Scaling.",
    tech: ["Terraform", "AWS", "Python", "Docker", "PostgreSQL", "JavaScript", "PowerShell"],
    github: "https://github.com/Faizan960/evershop-aws-platform",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Deploying a production-style containerized e-commerce platform on AWS requires coordinating networking, managed relational storage, container orchestration, edge security, and serverless automation reproducibly.",
      solution:
        "Provisioned the full EverShop v2.4.0 + PostgreSQL 15.17 stack using Terraform Infrastructure-as-Code in AWS ap-south-1 across six structured infrastructure workstreams.",
      features: [
        "Multi-tier AWS VPC networking with Application Load Balancer (ALB), CloudFront, and AWS WAFv2",
        "Containerized EverShop deployment on ECS backed by EC2 Auto Scaling and Amazon ECR",
        "Managed PostgreSQL 15.17 on Amazon RDS with S3 asset storage and AWS Lambda automation",
        "Automated verification scripts, CI/CD workflows, and reproducible Terraform modules",
      ],
      architecture: [
        "Infrastructure-as-Code: Terraform (`infrastructure/`) targeting AWS Mumbai (ap-south-1)",
        "Compute & Containers: ECS on EC2 with ECR registry and Auto Scaling (`application/`, `ci-cd/`)",
        "Data & Serverless: Amazon RDS (PostgreSQL 15.17), S3, and Python AWS Lambda (`lambda/`, `scripts/`)",
      ],
      contribution:
        "Designed, provisioned, and tested all six AWS deployment workstreams using Terraform, Python, and AWS Free Account Plan-compatible services at github.com/Faizan960/evershop-aws-platform.",
    },
  },
  {
    repoSlug: "niyyah-app",
    fullTitle: "Niyyah — Intentional Muslim Living & Prayer Lock Companion",
    category: "Mobile / Android",
    summary:
      "A Kotlin-based Android companion (formerly SalahLock) that gently blocks distracting apps during Islamic prayer windows and unlocks them once prayer is verified, alongside prayer times, Qibla direction, Quran, and Hadith & Azkar.",
    tech: ["Kotlin", "Android", "TypeScript"],
    github: "https://github.com/Faizan960/Niyyah.app",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Digital distractions and habitual app usage can pull attention away during daily Islamic prayer windows.",
      solution:
        "Build a calm Android companion that blocks selected distracting apps during prayer windows—including a 5-minute pre-prayer buffer—and lifts the lock immediately after prayer verification.",
      features: [
        "App blocking during prayer windows with per-prayer and Jumu'ah overrides plus a 5-minute pre-prayer buffer",
        "Full-screen lock overlay with immediate unlock upon prayer verification",
        "Unified prayer verification supporting voice speech recognition (with fuzzy matching) and typing confirmation",
        "GPS-based prayer times with offline caching, Qibla direction, Quran reader, Hadith & Azkar library, and streaks",
      ],
      architecture: [
        "Native Android application written in Kotlin (`app/`, Gradle Kotlin DSL `build.gradle.kts`)",
        "Companion Cloudflare Worker / TypeScript configuration (`cloudflare/`)",
        "Local offline caching for GPS-based prayer times and spiritual reflection records",
      ],
      contribution:
        "Designed and actively developing the Android app, prayer-lock verification flow, and supporting services at github.com/Faizan960/Niyyah.app.",
      futureScope: ["Finalize production-readiness preparation for the first public Google Play release"],
    },
  },
  {
    repoSlug: "niyyah-space",
    fullTitle: "NIFA — Static Product Portfolio for Niyyah, PaperOS, Wrong Turn & QuietDude",
    category: "Web Development",
    summary:
      "A zero-build-step static product showcase built with HTML, CSS, and vanilla JavaScript for NIFA's product suite (Niyyah, PaperOS, Wrong Turn, and QuietDude), deployed via Cloudflare Workers Static Assets.",
    tech: ["HTML", "CSS", "JavaScript"],
    github: "https://github.com/Faizan960/Niyyah.space",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Product suites need a fast, lightweight marketing and documentation site that can be previewed and deployed anywhere without heavy build tooling.",
      solution:
        "Built a pure HTML, CSS, and vanilla JavaScript static site with dedicated product pages and Cloudflare Workers Static Assets configuration (`wrangler.jsonc`).",
      features: [
        "Multi-page static showcase covering NIFA homepage, About, Contact, and individual product pages",
        "Zero build step or package installation required for local preview or deployment",
        "Configured for Cloudflare Workers Static Assets (`wrangler.jsonc`)",
      ],
      architecture: [
        "Static Pages: `index.html`, `about/`, `contact/`, and `products/`",
        "Shared Styles & Scripts: `assets/` using vanilla HTML, CSS, and JavaScript",
      ],
      contribution:
        "Built and structured the static product showcase and Cloudflare Workers deployment config at github.com/Faizan960/Niyyah.space.",
    },
  },
  {
    repoSlug: "gramcare-ai-vbyld-2027",
    fullTitle: "GramCare — AI-Powered Offline Disease Outbreak Monitoring System",
    category: "AI / Machine Learning",
    summary:
      "An offline-first healthcare monitoring platform designed for rural and low-connectivity communities, enabling health workers to record symptoms offline, run on-device AI-assisted symptom classification, sync when connectivity returns, and analyze outbreak signals.",
    tech: ["Flutter", "Python", "Machine Learning", "React", "Node.js", "PostgreSQL", "JavaScript"],
    github: "https://github.com/Faizan960/GramCare-AI-VBYLD-2027",
    liveUrl: "https://gramcare-nine.vercel.app/",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Rural and low-connectivity communities lack continuous internet access, making timely symptom recording, triage, and early disease outbreak monitoring difficult for frontline health workers.",
      solution:
        "Provide an offline-first platform combining a Flutter mobile app with on-device AI-assisted symptom classification, automatic synchronization when connectivity returns, and a React + Node.js analytics dashboard backed by PostgreSQL.",
      features: [
        "Offline-first patient symptom recording for rural and low-connectivity environments",
        "On-device AI-assisted symptom classification without requiring continuous internet access",
        "Deferred record synchronization when network connectivity returns",
        "Aggregated health data analytics for time trends, geographic patterns, case clusters, and outbreak signals",
      ],
      architecture: [
        "Mobile App (`app/`): Flutter application implementing offline-first symptom capture and sync workflows",
        "AI & Analytics (`ai/`): Python machine learning pipeline for symptom classification and pattern analysis",
        "Backend & Dashboard (`backend/`, `dashboard/`): Node.js API, PostgreSQL database, and React monitoring dashboard",
      ],
      contribution:
        "Project Lead responsible for system architecture, Flutter offline-first app, Python ML classification, Node.js + PostgreSQL backend, and React dashboard.",
    },
  },
  {
    repoSlug: "gramcare-ai",
    fullTitle: "GramCare — AI-Powered Offline Disease Outbreak Monitoring System (Docs)",
    category: "AI / Machine Learning",
    summary:
      "Documentation and specification repository for GramCare, an offline-first healthcare monitoring platform designed for rural and low-connectivity communities.",
    tech: ["Python", "Machine Learning", "Flutter", "React", "Node.js", "PostgreSQL"],
    github: "https://github.com/Faizan960/GramCare-Ai",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Rural and low-connectivity communities need an offline-capable workflow to record symptoms and detect potential disease outbreaks early.",
      solution:
        "Documents the GramCare offline-first architecture, team responsibilities, AI symptom classification concept, and synchronization design.",
      features: [
        "Offline-first symptom capture and deferred synchronization specification",
        "System architecture and team research documentation (`Documentation/`, `README.md`)",
      ],
      architecture: [
        "Repository modules: `Documentation/` and `README.md` covering system design and validation plan",
      ],
      contribution:
        "Authored system architecture and project documentation as Project Lead at github.com/Faizan960/GramCare-Ai.",
    },
  },
  {
    repoSlug: "quietdude",
    fullTitle: "QuietDude — Privacy-First Android Notification Rules Engine",
    category: "Mobile / Android",
    summary:
      "A privacy-first Android application built with Flutter and Kotlin for defining independent notification rules, featuring local rule storage, a deterministic rule engine, a Kotlin notification-listener service, and Android 15+ quiet mode.",
    tech: ["Flutter", "Dart", "Kotlin", "Android"],
    github: "https://github.com/Faizan960/QuietDude",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Users need fine-grained, privacy-preserving control over how incoming Android notifications behave without relying on cloud services or invasive background tracking.",
      solution:
        "Built a local-first Flutter + Kotlin app with a deterministic rule engine, typed platform channel boundary, versioned rule snapshots, and Android NotificationListenerService integration.",
      features: [
        "Local rule storage and deterministic rule evaluation engine",
        "Android NotificationListenerService observation and opt-in post-arrival dismissal for selected apps",
        "Versioned rule snapshot applied directly by the native Kotlin listener while bound",
        "Explicitly confirmed device-wide quiet mode support on Android 15+",
      ],
      architecture: [
        "UI & Rule Engine: Flutter / Dart (`lib/`, `test/`, `UI-UX/`)",
        "Native Android Boundary: Kotlin notification-observation service (`android/`) over a typed platform channel",
      ],
      contribution:
        "Built the Flutter rule engine UI, typed platform boundary, and Kotlin notification-listener service at github.com/Faizan960/QuietDude.",
    },
  },
  {
    repoSlug: "aws-hackathon-2026",
    fullTitle: "ActionFlow — Agentic Assistant & Workflow Simulation",
    category: "Web Development",
    summary:
      "An independent Alexa+-style web simulation demonstrating agentic workflows: accepts natural-language requests, plans permitted actions, executes them via a local API, and persists workspace state.",
    tech: ["TypeScript", "React", "Node.js", "HTML"],
    github: "https://github.com/Faizan960/AWS-Hackathon-2026",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Demonstrating agentic natural-language assistants requires clear action validation, deterministic server-side execution, and persistent state across refreshes.",
      solution:
        "Implemented a TypeScript + Vite web application paired with a local server API that validates and executes a restricted action set (`create_task`, `create_reminder`, `add_shopping_items`) with atomic JSON state persistence.",
      features: [
        "Natural-language request parsing into a planned set of permitted actions",
        "Server-side action validation and execution (`create_task`, `create_reminder`, `add_shopping_items`)",
        "Atomic workspace persistence to `.actionflow-data/state.json` surviving refreshes and restarts",
        "Full CRUD operations for tasks, reminders, and shopping items with local fallback",
      ],
      architecture: [
        "Frontend: TypeScript + Vite web client (`src/`, `index.html`)",
        "Backend: Local API server (`server/`) with atomic JSON workspace persistence",
      ],
      contribution:
        "Built the ActionFlow agentic workflow simulation, server-side action executor, and TypeScript UI at github.com/Faizan960/AWS-Hackathon-2026.",
    },
  },
  {
    repoSlug: "smart-india-hackathon-sih-26163",
    fullTitle: "WATCHTOWER — Automated Security Assessment & Threat Verification Platform",
    category: "Cloud & DevOps",
    summary:
      "Built for Smart India Hackathon 2026 (SIH26163), WATCHTOWER runs an 11-stage security assessment pipeline across multiple analyzers, normalizes and correlates signals, and verifies findings with controlled probes.",
    tech: ["Python", "Docker", "JavaScript", "HTML"],
    github: "https://github.com/Faizan960/Smart-India-Hackathon---SIH-26163",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Raw security scanners produce noisy, disconnected alerts without verifying whether a flagged issue is actually exploitable when exercised.",
      solution:
        "Created an 11-stage security-assessment pipeline integrating Semgrep, Gitleaks, OSV-Scanner, npm audit, security-headers, OWASP ZAP baseline, and Nuclei into a normalized schema with Risk Score and JSON + HTML reporting.",
      features: [
        "11-stage multi-tool security pipeline (Semgrep, Gitleaks, OSV-Scanner, npm audit, OWASP ZAP, Nuclei)",
        "Cross-tool signal normalization and deterministic duplicate grouping",
        "Controlled evidence-producing probes to verify high-value findings",
        "WATCHTOWER Risk Score calculation with automated JSON and HTML reports",
      ],
      architecture: [
        "Pipeline Orchestrator: Multi-stage analyzer runner normalizing outputs into one unified schema",
        "Verification & Reporting: Evidence-producing probe engine and JSON + HTML report generator",
      ],
      contribution:
        "Built the multi-tool integration pipeline, normalization schema, and verification workflow for SIH26163 at github.com/Faizan960/Smart-India-Hackathon---SIH-26163.",
    },
  },
  {
    repoSlug: "smart-india-hackathon",
    fullTitle: "AWS Sentinel (SIH 26073) — AI/ML Anomaly Detection for Weather Stations",
    category: "AI / Machine Learning",
    summary:
      "Built for Smart India Hackathon 2026 (SIH26073), AWS Sentinel is a web-based telemetry monitoring and ML anomaly detection system for Automatic Weather Stations using an unsupervised Isolation Forest model.",
    tech: ["Python", "Machine Learning", "JavaScript", "HTML", "Docker"],
    github: "https://github.com/Faizan960/Smart-India-Hackathon",
    liveUrl: "https://smart-india-hackathon-ebon.vercel.app",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Automatic Weather Stations continuously emit temperature, humidity, pressure, and wind telemetry where sensor spikes, frozen readings, or drift can corrupt forecasts if undetected.",
      solution:
        "Combined historical and live meteorological telemetry with an unsupervised Isolation Forest model, temporal/rolling feature engineering, fault classification, anomaly injection, and a real-time web visualization dashboard.",
      features: [
        "Unsupervised Isolation Forest anomaly detection over meteorological telemetry",
        "Temporal and rolling feature engineering (`data_gen.py`, `detectors.py`, `fusion.py`)",
        "Fault classification and interactive anomaly injection for testing",
        "Real-time telemetry visualization dashboard deployed on Vercel",
      ],
      architecture: [
        "ML & Detection Engine: Python (`detectors.py`, `fusion.py`, `data_gen.py`) with Isolation Forest",
        "API & Web Dashboard: `api/`, `dev_server.js`, and interactive JS/HTML telemetry dashboard",
      ],
      contribution:
        "Implemented the Isolation Forest detection pipeline, feature engineering, and telemetry dashboard for SIH26073 at github.com/Faizan960/Smart-India-Hackathon.",
    },
  },
  {
    repoSlug: "wrong-turn",
    fullTitle: "Wrong Turn — Psychological Deceptive-Cue Arcade Game",
    category: "Tools & Design",
    summary:
      "A fast-paced psychological arcade game in development built around deceptive directional cues ('The arrow lies'), challenging players to question instincts and adapt under changing rules.",
    tech: ["C#", "Unity", "TypeScript", "HTML"],
    github: "https://github.com/Faizan960/Wrong-Turn",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Standard reaction games test reflex alone rather than cognitive inhibition and adaptability when visual cues conflict with changing rules.",
      solution:
        "Designing an arcade game where directional arrows can be deceptive, forcing players to observe cues, resist automatic impulses, and adapt as rules shift.",
      features: [
        "Deceptive directional cue mechanics where arrows may mislead the player",
        "Escalating rule changes testing focus, cognitive control, and reaction speed",
      ],
      architecture: [
        "Game Client: Unity / C# project (`Assets/`, `Packages/`, `ProjectSettings/`)",
        "Supporting Backend & Tooling: `backend/` (TypeScript) and design documentation (`REDESIGN.md`, `SETUP.md`)",
      ],
      contribution:
        "Designing and developing the core deceptive-cue gameplay loop and supporting services at github.com/Faizan960/Wrong-Turn.",
    },
  },
  {
    repoSlug: "testing",
    fullTitle: "Testing — Kotlin Experimental Sandbox",
    category: "Mobile / Android",
    summary:
      "A Kotlin repository used for experimenting with Android and Kotlin concepts, prototypes, and feature tests.",
    tech: ["Kotlin", "Android"],
    github: "https://github.com/Faizan960/Testing",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Validating new Kotlin and Android patterns in isolation before integrating them into production mobile apps.",
      solution:
        "Maintains a dedicated Kotlin sandbox repository for rapid prototyping and verification.",
      features: [
        "Isolated Kotlin testbed for mobile prototypes and API experiments",
      ],
      architecture: [
        "Kotlin project structure for standalone feature verification",
      ],
      contribution:
        "Created and maintained as a Kotlin prototyping sandbox at github.com/Faizan960/Testing.",
    },
  },
  {
    repoSlug: "github-explore-page",
    fullTitle: "GitHub Explore — Trending Repositories & Developer Discovery UI",
    category: "Web Development",
    summary:
      "A modern GitHub exploration platform built with React 18, Vite, TypeScript, and Tailwind CSS to discover trending repositories, filter by category/topic, and view developer contribution graphs.",
    tech: ["TypeScript", "React", "Tailwind CSS", "Vite"],
    github: "https://github.com/Faizan960/Github-Explore-Page",
    liveUrl: "https://github-explore-page.vercel.app",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Developers need a clean, personalized interface to browse trending repositories, filter by topic, and manage interests in one place.",
      solution:
        "Built a responsive React 18 + TypeScript + Tailwind CSS web app powered by Vite with category/topic filters, contribution graph visualization, and dark/light theme support.",
      features: [
        "Trending repositories view (Daily, Weekly, Monthly) with category and topic filters",
        "Star/unstar repositories and follow/unfollow developer interactions",
        "GitHub-style contribution graph and editable profile with avatar upload",
        "Dark/Light theme toggle and responsive layout",
      ],
      architecture: [
        "Frontend: React 18 + TypeScript + Tailwind CSS bundled with Vite (`src/`, `vite.config.ts`)",
        "Deployment: Live static web application hosted on Vercel",
      ],
      contribution:
        "Designed and implemented the responsive React + TypeScript interface at github.com/Faizan960/Github-Explore-Page.",
    },
  },
  {
    repoSlug: "deepfakedetection",
    fullTitle: "DeepShield AI — Deepfake Detection System",
    category: "AI / Machine Learning",
    summary:
      "A Python and TypeScript deepfake detection system combining deep learning neural network analysis with forensic techniques and explainable AI heatmap visualizations to identify AI-generated fake images.",
    tech: ["Python", "TypeScript", "Next.js", "React"],
    github: "https://github.com/Faizan960/Deepfakedetection",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Advancements in GANs and generative AI make realistic fake images increasingly accessible, threatening personal privacy, information security, and trust in digital media.",
      solution:
        "Combine neural network analysis with forensic techniques and explainable AI heatmap visualizations to classify uploaded images as real or AI-generated.",
      features: [
        "Image upload and analysis pipeline to classify real versus AI-generated media",
        "Explainable AI heatmap visualizations highlighting manipulated regions",
        "Forensic analysis combined with deep learning inference",
      ],
      architecture: [
        "Frontend: Next.js + React + TypeScript UI for image upload and heatmap visualization",
        "Backend: Python inference and forensic pipeline (`run.py`, `Code/`) exposed via HTTP/REST API",
      ],
      contribution:
        "Built the full-stack deepfake detection pipeline and explainable visualization interface at github.com/Faizan960/Deepfakedetection.",
    },
  },
  {
    repoSlug: "collab-notes",
    fullTitle: "CollabNotes — Real-Time Collaborative Note-Taking Platform",
    category: "Web Development",
    summary:
      "A React 18 and Firebase real-time collaborative note-taking platform enabling groups to create, share, organize into folders, and attach files to notes in shared workspaces.",
    tech: ["JavaScript", "React", "Firebase"],
    github: "https://github.com/Faizan960/Collab-Notes",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Teams and study groups need a shared workspace where notes, folders, and attachments stay synchronized in real time with role-based group access.",
      solution:
        "Built a web-based collaborative note-taking platform powered by React 18 and Firebase Authentication, Realtime Database, and Storage for instant multi-user synchronization.",
      features: [
        "Secure signup and login using Firebase Authentication",
        "Group collaboration with shared workspaces, friend invitations, and role-based member access",
        "Real-time note synchronization, folder organization, and in-group search",
        "Auto-save with manual save option and file attachments (PDFs, images, documents)",
      ],
      architecture: [
        "Frontend: React.js 18 with Lucide React icons and React Hot Toast notifications (`src/`)",
        "Backend & Sync: Firebase Realtime Database (`firebase-database-rules.json`) and Firebase Storage (`firebase-storage-rules.txt`)",
      ],
      contribution:
        "Implemented the React collaborative workspace, Firebase real-time sync rules, and file attachment flows at github.com/Faizan960/Collab-Notes.",
    },
  },
  {
    repoSlug: "quiz-web",
    fullTitle: "Social Mirror (Quizly) — Interactive Q&A & Custom Trivia SaaS",
    category: "Web Development",
    summary:
      "An AI-powered interactive web application built with Next.js, TypeScript, and PostgreSQL/Supabase for anonymous friend Q&As, personality perception metrics, and custom trivia games.",
    tech: ["TypeScript", "Next.js", "React", "PostgreSQL", "Tailwind CSS"],
    github: "https://github.com/Faizan960/Quiz-web",
    liveUrl: "https://quiz-web-eight-gilt.vercel.app",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Social Q&A and trivia experiences often rely on plain forms rather than engaging, shareable personality insights and custom game loops.",
      solution:
        "Built Social Mirror (Quizly) using Next.js App Router, TypeScript, and SQL-backed persistence (`SETUP-QUIZLY.sql`, `SETUP-SOCIAL-MIRROR.sql`) with an algorithmic insight engine and Cyber-Cream Minimalist UI.",
      features: [
        "Anonymous friend Q&As and personality perception metrics",
        "Custom trivia game creation and shareable personality reports",
        "Algorithmic engine transforming Q&A responses into structured insights",
        "SQL schema migrations (`SETUP-DATABASE.sql`, `SETUP-QUIZLY.sql`, `SETUP-SOCIAL-MIRROR.sql`)",
      ],
      architecture: [
        "Full-Stack Web: Next.js App Router + TypeScript (`app/`, `components/`, `lib/`)",
        "Database: PostgreSQL / PLpgSQL schema (`SETUP-DATABASE.sql`) deployed with Vercel",
      ],
      contribution:
        "Built the Next.js full-stack application, SQL database schemas, and interactive UI at github.com/Faizan960/Quiz-web.",
    },
  },
  {
    repoSlug: "devops-practice",
    fullTitle: "DevOps-Practice — Hands-On Linux, Bash & Automation Journey",
    category: "Cloud & DevOps",
    summary:
      "A structured hands-on DevOps learning repository covering daily Bash scripting, Linux administration, Git workflows, Docker containers, and shell automation scripts.",
    tech: ["Linux", "Git", "Docker", "Python"],
    github: "https://github.com/Faizan960/DevOps-Practice",
    detail: {
      ...EMPTY_EXTRAS,
      problem:
        "Building strong DevOps fundamentals requires daily, practical exercises across Linux commands, Bash scripting, process management, and containerization.",
      solution:
        "Organized a day-by-day repository (`Day-01` through `Day-09+`) with runnable Bash scripts, automation utilities (`auto-commit.sh`), and documented exercises.",
      features: [
        "Progressive daily modules covering Linux file operations, conditionals, loops, functions, and script arguments",
        "Practical automation scripts including backup utilities and `auto-commit.sh`",
        "Hands-on practice with Git workflows, Docker, and shell scripting",
      ],
      architecture: [
        "Structured daily folders (`Day-01` .. `Day-09`) with standalone executable Shell and Python scripts",
      ],
      contribution:
        "Authored and practiced all daily Linux, Bash, and automation modules at github.com/Faizan960/DevOps-Practice.",
    },
  },
];

function normalizeKey(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\+\+/g, "cpp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BY_SLUG = new Map<string, GitHubCaseStudyTemplate>();
const BY_GITHUB_URL = new Map<string, GitHubCaseStudyTemplate>();

for (const entry of GITHUB_CASE_STUDIES) {
  BY_SLUG.set(entry.repoSlug, entry);
  BY_GITHUB_URL.set(entry.github.toLowerCase(), entry);
}

// Aliases for baseline portfolio IDs that differ slightly from GitHub repo names
BY_SLUG.set("gramcare", GITHUB_CASE_STUDIES.find((e) => e.repoSlug === "gramcare-ai-vbyld-2027")!);
BY_SLUG.set("deepfake-detection", GITHUB_CASE_STUDIES.find((e) => e.repoSlug === "deepfakedetection")!);

export function findGitHubCaseStudyTemplate(
  project: Pick<MutableProject, "id" | "name" | "github">,
): GitHubCaseStudyTemplate | null {
  if (project.github) {
    const byUrl = BY_GITHUB_URL.get(project.github.trim().replace(/\/+$/, "").toLowerCase());
    if (byUrl) return byUrl;
  }

  const idNorm = normalizeKey(project.id);
  const direct = BY_SLUG.get(idNorm);
  if (direct) return direct;

  // Strip trailing -<github_repo_id> suffix (e.g. niyyah-app-1298303842 -> niyyah-app)
  const withoutNumericSuffix = idNorm.replace(/-\d+$/, "");
  if (BY_SLUG.has(withoutNumericSuffix)) {
    return BY_SLUG.get(withoutNumericSuffix)!;
  }

  const nameNorm = normalizeKey(project.name);
  if (BY_SLUG.has(nameNorm)) {
    return BY_SLUG.get(nameNorm)!;
  }

  return null;
}

function hasUsableDetail(detail: MutableProjectDetail): boolean {
  const hasReservedWithBody = detail.reservedSections.some(
    (r) => typeof r.body === "string" && r.body.trim().length > 0,
  );
  const hasEmptyReservedPlaceholders = detail.reservedSections.some((r) => r.body === null);

  if (detail.features.length > 0 || detail.architecture.length > 0) {
    return true;
  }
  if ((detail.problem !== null || detail.solution !== null) && !hasEmptyReservedPlaceholders) {
    return true;
  }
  return hasReservedWithBody;
}

const GENERIC_CATEGORY_SET = new Set([
  "software",
  "typescript",
  "javascript",
  "python",
  "kotlin",
  "java",
  "html",
  "css",
  "shell",
  "dockerfile",
  "c++",
  "c",
  "c#",
  "dart",
  "go",
  "rust",
  "other",
]);

/**
 * Returns a canonical deduplication key for a project so seeded baseline rows
 * (e.g. `gramcare`, `niyyah-app`, `deepfake-detection`, `collab-notes`) and
 * synced GitHub rows (e.g. `gramcare-ai-vbyld-2027`, `gramcare-ai`,
 * `niyyah-app-1298303842`, `deepfakedetection`, `collab-notes-1067104054`)
 * collapse cleanly into a single project entry.
 */
export function getCanonicalProjectKey(
  project: Pick<MutableProject, "id" | "name" | "github">,
): string {
  const idNorm = normalizeKey(project.id).replace(/-\d+$/, "");
  const nameNorm = normalizeKey(project.name);
  const urlNorm = project.github
    ? normalizeKey(project.github.split("/").pop() || "")
    : "";

  const candidates = [idNorm, nameNorm, urlNorm];
  for (const c of candidates) {
    if (c === "gramcare" || c === "gramcare-ai-vbyld-2027" || c === "gramcare-ai") {
      return "gramcare";
    }
    if (c === "niyyah-app") return "niyyah-app";
    if (c === "deepfake-detection" || c === "deepfakedetection") {
      return "deepfake-detection";
    }
    if (c === "collab-notes") return "collab-notes";
  }

  return idNorm || nameNorm;
}

/**
 * Enriches a project with its grounded GitHub case study when its own summary,
 * category, tech stack, or detail fields are still unpopulated / generic.
 * Never overwrites custom admin-written case studies.
 */
export function enrichProjectWithGitHubCaseStudy(project: MutableProject): MutableProject {
  const template = findGitHubCaseStudyTemplate(project);
  if (!template) return project;

  const isGenericSummary =
    !project.summary || project.summary.trim().startsWith("GitHub repository:");
  const isGenericCategory =
    !project.category || GENERIC_CATEGORY_SET.has(project.category.trim().toLowerCase());
  const needsDetail = !hasUsableDetail(project.detail);

  if (!isGenericSummary && !isGenericCategory && !needsDetail && project.tech.length > 0) {
    return project;
  }

  return {
    ...project,
    fullTitle: project.fullTitle ?? template.fullTitle,
    category: isGenericCategory ? template.category : project.category,
    summary: isGenericSummary ? template.summary : project.summary,
    tech: project.tech.length > 0 ? project.tech : template.tech,
    github: project.github ?? template.github,
    liveUrl: project.liveUrl ?? template.liveUrl ?? null,
    detail: needsDetail ? template.detail : project.detail,
  };
}

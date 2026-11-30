import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  private: boolean;
}

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"];
type SkillRow = Pick<
  Database["public"]["Tables"]["skills"]["Row"],
  "id" | "category_id" | "name" | "is_visible"
>;
type TechRow = Database["public"]["Tables"]["technologies"]["Row"];

interface EnrichedRepoSignals {
  repo: GitHubRepo;
  rankedLanguages: string[];
  readmeSummary: string | null;
  matchedTechNames: string[];
  matchedSkills: SkillRow[];
  inferredCategory: string;
  generatedDetail: Json;
}

const TECH_ALIASES: Record<string, string> = {
  ts: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  javascript: "JavaScript",
  py: "Python",
  python: "Python",
  kt: "Kotlin",
  kotlin: "Kotlin",
  nextjs: "Next.js",
  "next.js": "Next.js",
  next: "Next.js",
  reactjs: "React",
  "react.js": "React",
  react: "React",
  tailwind: "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  "tailwind css": "Tailwind CSS",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  pgsql: "PostgreSQL",
  supabase: "Supabase",
  docker: "Docker",
  aws: "AWS",
  "amazon web services": "AWS",
  nodejs: "Node.js",
  "node.js": "Node.js",
  node: "Node.js",
  cpp: "C++",
  "c++": "C++",
  html: "HTML",
  html5: "HTML",
  css: "CSS",
  css3: "CSS",
  git: "Git",
  github: "GitHub",
  linux: "Linux",
  terraform: "Terraform",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  threejs: "Three.js",
  "three.js": "Three.js",
  tensorflow: "TensorFlow",
  pytorch: "PyTorch",
  opencv: "OpenCV",
  fastapi: "FastAPI",
  flask: "Flask",
  django: "Django",
  android: "Android",
  flutter: "Flutter",
  firebase: "Firebase",
  mongodb: "MongoDB",
  redis: "Redis",
  graphql: "GraphQL",
  prisma: "Prisma",
  vercel: "Vercel",
  vite: "Vite",
};

const GENERIC_CATEGORIES = new Set([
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
  "go",
  "rust",
  "jupyter notebook",
  "other",
]);

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\+\+/g, "cpp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeGithubUrl(url: string | null | undefined): string {
  if (!url) return "";
  return url.trim().replace(/\/+$/, "").toLowerCase();
}

function createEmptyProjectDetail(): Json {
  return {
    problem: null,
    solution: null,
    features: [],
    architecture: [],
    contribution: null,
    challenges: [],
    lessons: [],
    futureScope: [],
    screenshots: [],
    reservedSections: [],
  };
}

function isEmptyDetail(detail: Json | null | undefined): boolean {
  if (!detail || typeof detail !== "object" || Array.isArray(detail)) {
    return true;
  }
  const d = detail as Record<string, unknown>;
  const hasArray = (key: string) => Array.isArray(d[key]) && (d[key] as unknown[]).length > 0;
  const hasFilledReserved =
    Array.isArray(d.reservedSections) &&
    d.reservedSections.some(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        typeof (entry as Record<string, unknown>).body === "string" &&
        ((entry as Record<string, unknown>).body as string).trim().length > 0,
    );
  return (
    !d.problem &&
    !d.solution &&
    !d.contribution &&
    !hasArray("features") &&
    !hasArray("architecture") &&
    !hasArray("challenges") &&
    !hasArray("lessons") &&
    !hasArray("futureScope") &&
    !hasFilledReserved
  );
}

function cleanMarkdownText(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildCaseStudyDetailFromRepo(
  owner: string,
  repo: GitHubRepo,
  readmeText: string,
  readmeSummary: string | null,
  rankedLanguages: string[],
  matchedTechNames: string[],
  rootEntries: string[],
): Json {
  if (!readmeText && !repo.description && rankedLanguages.length === 0) {
    return createEmptyProjectDetail();
  }

  const lines = readmeText.split(/\r?\n/);
  let currentSection = "intro";
  let inCodeBlock = false;
  const sections = new Map<string, { paragraphs: string[]; bullets: string[] }>();
  const ensureSection = (name: string) => {
    if (!sections.has(name)) {
      sections.set(name, { paragraphs: [], bullets: [] });
    }
    return sections.get(name)!;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("```") || line.startsWith("~~~")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock || !line) continue;

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      const headingText = cleanMarkdownText(headingMatch[1]!).toLowerCase();
      if (headingText.includes("table of contents")) {
        currentSection = "toc";
      } else if (headingText.includes("problem") || headingText.includes("why")) {
        currentSection = "problem";
      } else if (
        headingText.includes("feature") ||
        headingText.includes("what's actually implemented") ||
        headingText.includes("capabilities")
      ) {
        currentSection = "features";
      } else if (
        headingText.includes("architecture") ||
        headingText.includes("structure") ||
        headingText.includes("how it works") ||
        headingText.includes("methodology")
      ) {
        currentSection = "architecture";
      } else if (headingText.includes("challenge") || headingText.includes("limitation")) {
        currentSection = "challenges";
      } else if (
        headingText.includes("future") ||
        headingText.includes("roadmap") ||
        headingText.includes("enhancement")
      ) {
        currentSection = "future";
      } else if (headingText.includes("learn") || headingText.includes("topic")) {
        currentSection = "lessons";
      } else if (
        headingText.includes("overview") ||
        headingText.includes("concept") ||
        headingText.includes("about")
      ) {
        currentSection = "overview";
      } else {
        currentSection = "other";
      }
      continue;
    }

    if (currentSection === "toc") continue;

    if (
      line.startsWith("![") ||
      line.startsWith("[![") ||
      line.startsWith("<") ||
      line.startsWith("---") ||
      line.startsWith("===")
    ) {
      continue;
    }

    const bulletMatch = line.match(/^[-*+]\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = cleanMarkdownText(bulletMatch[1]!);
      if (cleaned.length >= 10 && !cleaned.startsWith("#")) {
        ensureSection(currentSection).bullets.push(cleaned);
      }
      continue;
    }

    if (!line.startsWith(">")) {
      const cleaned = cleanMarkdownText(line);
      if (cleaned.length >= 20) {
        ensureSection(currentSection).paragraphs.push(cleaned);
      }
    }
  }

  const pickBullets = (key: string, limit = 7) =>
    (sections.get(key)?.bullets || []).slice(0, limit);
  const pickParagraph = (key: string) => {
    const paras = sections.get(key)?.paragraphs || [];
    if (paras.length === 0) return null;
    const joined = paras.slice(0, 2).join(" ");
    return joined.length <= 360 ? joined : `${joined.slice(0, 357).trimEnd()}...`;
  };

  const overviewText =
    pickParagraph("overview") || pickParagraph("intro") || readmeSummary || repo.description?.trim() || null;
  const problemText =
    pickParagraph("problem") ||
    (overviewText
      ? `Addresses the engineering and workflow needs behind ${repo.name}: ${overviewText}`
      : null);

  const features = pickBullets("features", 7);
  const archBullets = pickBullets("architecture", 6);
  const architecture = [...archBullets];

  if (architecture.length === 0 && rankedLanguages.length > 0) {
    architecture.push(`Primary implementation languages: ${rankedLanguages.join(", ")}`);
  }
  const meaningfulDirs = rootEntries
    .filter((entry) => !entry.startsWith(".") && !["LICENSE", "README.md", "readme.md"].includes(entry))
    .slice(0, 8);
  if (meaningfulDirs.length > 0 && architecture.length < 6) {
    architecture.push(`Repository layout includes: ${meaningfulDirs.join(", ")}`);
  }
  if (matchedTechNames.length > 0 && architecture.length < 6) {
    architecture.push(`Detected stack & tooling: ${matchedTechNames.slice(0, 8).join(", ")}`);
  }

  const challenges = pickBullets("challenges", 5);
  const lessons = pickBullets("lessons", 5);
  const futureScope = pickBullets("future", 5);

  const stackSuffix =
    matchedTechNames.length > 0 ? ` using ${matchedTechNames.slice(0, 5).join(", ")}` : "";
  const liveSuffix = repo.homepage?.trim() ? ` (live at ${repo.homepage.trim()})` : "";
  const contribution = `Built and maintained at github.com/${owner}/${repo.name}${stackSuffix}${liveSuffix}.`;

  return {
    problem: problemText,
    solution: overviewText,
    features,
    architecture,
    contribution,
    challenges,
    lessons,
    futureScope,
    screenshots: [],
    reservedSections: [],
  };
}

function getServiceSupabase(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    return null;
  }

  return createClient<Database>(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function authorizeRequest(
  request: NextRequest,
  supabaseAdmin: SupabaseClient<Database>,
): Promise<
  | { authorized: true; mode: "cron" | "admin" }
  | { authorized: false; status: number; error: string }
> {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      authorized: false,
      status: 401,
      error: "Missing Bearer authorization token.",
    };
  }

  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && token === cronSecret) {
    return { authorized: true, mode: "cron" };
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData.user) {
    return {
      authorized: false,
      status: 401,
      error: "Invalid or expired authorization token.",
    };
  }

  const { data: adminRow, error: adminError } = await supabaseAdmin
    .from("admin_users")
    .select("is_active")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminError || !adminRow?.is_active) {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: User is not an allowlisted portfolio administrator.",
    };
  }

  return { authorized: true, mode: "admin" };
}

function extractReadmeSummary(markdown: string): string | null {
  const lines = markdown.split(/\r?\n/);
  let inCodeBlock = false;
  const paragraphLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith("```") || line.startsWith("~~~")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    if (!line) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    // Skip headings, badges, HTML blocks, blockquotes, horizontal rules, list items
    if (
      line.startsWith("#") ||
      line.startsWith("![") ||
      line.startsWith("[![") ||
      line.startsWith("<") ||
      line.startsWith("---") ||
      line.startsWith("===") ||
      line.startsWith(">") ||
      /^[-*+]\s+/.test(line)
    ) {
      continue;
    }

    // Strip inline markdown links/formatting cleanly
    const cleaned = line
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (cleaned.length >= 20) {
      paragraphLines.push(cleaned);
    }
  }

  if (paragraphLines.length === 0) return null;
  const joined = paragraphLines.join(" ").trim();
  if (joined.length <= 240) return joined;
  return `${joined.slice(0, 237).trimEnd()}...`;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsTerm(haystackLower: string, termLower: string): boolean {
  if (!termLower || termLower.length < 2) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(termLower)}([^a-z0-9]|$)`, "i");
  return pattern.test(haystackLower);
}

function canonicalizeTechName(raw: string, existingTechByNorm: Map<string, TechRow>): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (TECH_ALIASES[lower]) {
    return TECH_ALIASES[lower]!;
  }
  const norm = slugifyId(trimmed);
  if (TECH_ALIASES[norm]) {
    return TECH_ALIASES[norm]!;
  }
  const existing = existingTechByNorm.get(norm);
  if (existing) {
    return existing.name;
  }
  return trimmed;
}

function inferProjectCategory(
  matchedSkills: SkillRow[],
  techNames: string[],
  searchCorpusLower: string,
): string {
  const scores: Record<string, number> = {
    "AI / Machine Learning": 0,
    "Mobile / Android": 0,
    "Web Development": 0,
    "Cloud & DevOps": 0,
    "Tools & Design": 0,
  };

  for (const sk of matchedSkills) {
    const cat = sk.category_id.toLowerCase();
    if (cat === "ai") scores["AI / Machine Learning"]! += 3;
    else if (cat === "web") scores["Web Development"]! += 3;
    else if (cat === "cloud") scores["Cloud & DevOps"]! += 3;
    else if (cat === "tools") scores["Tools & Design"]! += 2;
    else if (cat === "programming") {
      const sName = sk.name.toLowerCase();
      if (sName === "python") scores["AI / Machine Learning"]! += 1.5;
      if (sName === "kotlin") scores["Mobile / Android"]! += 2.5;
      if (sName === "typescript" || sName === "javascript") scores["Web Development"]! += 1.5;
    }
  }

  const techLower = new Set(techNames.map((t) => t.toLowerCase()));
  const bumpIfAny = (terms: string[], category: string, weight: number) => {
    for (const term of terms) {
      if (techLower.has(term) || textContainsTerm(searchCorpusLower, term)) {
        scores[category]! += weight;
      }
    }
  };

  bumpIfAny(
    ["ai", "machine learning", "deepfake", "tensorflow", "pytorch", "opencv", "llm", "nlp", "neural"],
    "AI / Machine Learning",
    2.5,
  );
  bumpIfAny(
    ["kotlin", "android", "flutter", "jetpack compose", "mobile", "apk", "react native"],
    "Mobile / Android",
    3.0,
  );
  bumpIfAny(
    ["aws", "docker", "kubernetes", "terraform", "devops", "ci/cd", "github actions", "ec2", "s3", "cloud"],
    "Cloud & DevOps",
    2.5,
  );
  bumpIfAny(
    ["next.js", "react", "tailwind css", "supabase", "postgresql", "html", "css", "fastapi", "node.js", "web"],
    "Web Development",
    2.0,
  );
  bumpIfAny(["figma", "cli", "design", "vscode", "tooling"], "Tools & Design", 1.5);

  let bestCategory = "Web Development";
  let bestScore = 0;
  for (const [cat, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  }

  return bestScore > 0 ? bestCategory : "Web Development";
}

async function fetchRepoSignals(
  owner: string,
  repo: GitHubRepo,
  githubToken: string,
  skillsList: SkillRow[],
  existingTechs: TechRow[],
): Promise<EnrichedRepoSignals> {
  const headers = {
    Authorization: `Bearer ${githubToken}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "faizan-portfolio-github-sync",
  };

  const [langRes, readmeRes, contentsRes] = await Promise.all([
    fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/languages`,
      { headers, cache: "no-store" },
    ).catch(() => null),
    fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/readme`,
      {
        headers: {
          ...headers,
          Accept: "application/vnd.github.raw+json",
        },
        cache: "no-store",
      },
    ).catch(() => null),
    fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/contents`,
      { headers, cache: "no-store" },
    ).catch(() => null),
  ]);

  // 1. Ranked languages (ignoring < 3% noise)
  const rankedLanguages: string[] = [];
  if (langRes && langRes.ok) {
    try {
      const langBytes = (await langRes.json()) as Record<string, number>;
      const entries = Object.entries(langBytes).filter(([, bytes]) => bytes > 0);
      const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
      if (totalBytes > 0) {
        entries
          .filter(([, bytes]) => bytes / totalBytes >= 0.03)
          .sort((a, b) => b[1] - a[1])
          .forEach(([lang]) => rankedLanguages.push(lang));
      }
    } catch {
      // Ignore malformed language payload
    }
  }

  // 2. README text & summary
  let readmeText = "";
  let readmeSummary: string | null = null;
  if (readmeRes && readmeRes.ok) {
    try {
      readmeText = await readmeRes.text();
      readmeSummary = extractReadmeSummary(readmeText);
    } catch {
      // Ignore README read error
    }
  }

  // 2b. Root repository entries for architecture context
  let rootEntries: string[] = [];
  if (contentsRes && contentsRes.ok) {
    try {
      const payload = (await contentsRes.json()) as { name?: string }[];
      if (Array.isArray(payload)) {
        rootEntries = payload
          .map((item) => item.name)
          .filter((n): n is string => typeof n === "string");
      }
    } catch {
      // Ignore malformed contents response
    }
  }

  // 3. Build search corpus & canonicalize technologies
  const existingTechByNorm = new Map(
    existingTechs.map((t) => [t.normalized_name.toLowerCase(), t]),
  );

  const searchCorpusLower = [
    repo.name,
    repo.description || "",
    repo.language || "",
    ...(repo.topics || []),
    ...rankedLanguages,
    readmeText.slice(0, 12000),
  ]
    .join(" \n ")
    .toLowerCase();

  const orderedTechNames: string[] = [];
  const seenTechNorms = new Set<string>();
  const addTechName = (raw: string | null | undefined) => {
    if (!raw) return;
    const canonical = canonicalizeTechName(raw, existingTechByNorm);
    if (!canonical) return;
    const norm = slugifyId(canonical);
    if (!norm || seenTechNorms.has(norm)) return;
    seenTechNorms.add(norm);
    orderedTechNames.push(canonical);
  };

  // Priority: ranked languages -> primary language -> topics
  for (const lang of rankedLanguages) addTechName(lang);
  addTechName(repo.language);
  for (const topic of repo.topics || []) addTechName(topic);

  // Keyword matches from aliases & existing technologies in README/description
  for (const [aliasKey, canonicalName] of Object.entries(TECH_ALIASES)) {
    if (aliasKey.length < 3 && aliasKey !== "ai" && aliasKey !== "ml") continue;
    if (textContainsTerm(searchCorpusLower, aliasKey)) {
      addTechName(canonicalName);
    }
  }
  for (const tech of existingTechs) {
    if (tech.name.length >= 3 && textContainsTerm(searchCorpusLower, tech.name.toLowerCase())) {
      addTechName(tech.name);
    }
  }

  // 4. Match against existing skills in Supabase
  const matchedSkills: SkillRow[] = [];
  const seenSkillIds = new Set<string>();
  const techNormSet = new Set(orderedTechNames.map((t) => slugifyId(t)));
  const techLowerSet = new Set(orderedTechNames.map((t) => t.toLowerCase()));

  for (const skill of skillsList) {
    if (skill.is_visible === false) continue;
    const skillLower = skill.name.toLowerCase();
    const skillSlug = slugifyId(skill.name);
    const canonicalSkill = canonicalizeTechName(skill.name, existingTechByNorm).toLowerCase();

    const matchesTech =
      techLowerSet.has(skillLower) ||
      techLowerSet.has(canonicalSkill) ||
      techNormSet.has(skillSlug);

    const matchesCorpus =
      skill.name.length >= 3 && textContainsTerm(searchCorpusLower, skillLower);

    if ((matchesTech || matchesCorpus) && !seenSkillIds.has(skill.id)) {
      seenSkillIds.add(skill.id);
      matchedSkills.push(skill);
    }
  }

  const inferredCategory = inferProjectCategory(
    matchedSkills,
    orderedTechNames,
    searchCorpusLower,
  );

  const generatedDetail = buildCaseStudyDetailFromRepo(
    owner,
    repo,
    readmeText,
    readmeSummary,
    rankedLanguages,
    orderedTechNames.slice(0, 10),
    rootEntries,
  );

  return {
    repo,
    rankedLanguages,
    readmeSummary,
    matchedTechNames: orderedTechNames.slice(0, 10),
    matchedSkills,
    inferredCategory,
    generatedDetail,
  };
}

async function linkProjectTechnologiesAndSkills(
  supabaseAdmin: SupabaseClient<Database>,
  projectId: string,
  signals: EnrichedRepoSignals,
  existingTechs: TechRow[],
  existingProjectTechIds: Set<string>,
  existingProjectSkillIds: Set<string>,
): Promise<{ techsLinked: number; skillsLinked: number }> {
  const byNormalized = new Map(
    existingTechs.map((t) => [t.normalized_name.toLowerCase(), t.id]),
  );
  const byName = new Map(existingTechs.map((t) => [t.name.toLowerCase(), t.id]));

  const resolvedTechIds: string[] = [];
  for (const rawName of signals.matchedTechNames) {
    const cleanName = rawName.trim();
    if (!cleanName) continue;
    const norm = slugifyId(cleanName);
    if (!norm) continue;

    let techId = byName.get(cleanName.toLowerCase()) || byNormalized.get(norm);
    if (!techId) {
      techId = norm;
      const { error: techErr } = await supabaseAdmin.from("technologies").upsert(
        {
          id: techId,
          name: cleanName,
          normalized_name: norm,
          is_visible: true,
        },
        { onConflict: "id" },
      );
      if (techErr) continue;

      const createdRow: TechRow = {
        id: techId,
        name: cleanName,
        normalized_name: norm,
        color_override: null,
        is_visible: true,
        description: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      existingTechs.push(createdRow);
      byNormalized.set(norm, techId);
      byName.set(cleanName.toLowerCase(), techId);
    }

    if (!resolvedTechIds.includes(techId)) {
      resolvedTechIds.push(techId);
    }
  }

  const newPtRows = resolvedTechIds
    .filter((tid) => !existingProjectTechIds.has(`${projectId}:${tid}`))
    .map((tid, idx) => ({
      project_id: projectId,
      technology_id: tid,
      sort_order: existingProjectTechIds.size + idx + 1,
    }));

  if (newPtRows.length > 0) {
    await supabaseAdmin
      .from("project_technologies")
      .upsert(newPtRows, { onConflict: "project_id,technology_id" });
    for (const row of newPtRows) {
      existingProjectTechIds.add(`${projectId}:${row.technology_id}`);
    }
  }

  const newPsRows = signals.matchedSkills
    .filter((sk) => !existingProjectSkillIds.has(`${projectId}:${sk.id}`))
    .map((sk, idx) => ({
      project_id: projectId,
      skill_id: sk.id,
      relationship_type: "uses",
      sort_order: existingProjectSkillIds.size + idx + 1,
    }));

  if (newPsRows.length > 0) {
    await supabaseAdmin
      .from("project_skills")
      .upsert(newPsRows, { onConflict: "project_id,skill_id" });
    for (const row of newPsRows) {
      existingProjectSkillIds.add(`${projectId}:${row.skill_id}`);
    }
  }

  return {
    techsLinked: newPtRows.length,
    skillsLinked: newPsRows.length,
  };
}

async function handleSync(request: NextRequest) {
  const supabaseAdmin = getServiceSupabase();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        success: false,
        error: "Server is missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 500 },
    );
  }

  const authResult = await authorizeRequest(request, supabaseAdmin);
  if (!authResult.authorized) {
    return NextResponse.json(
      { success: false, error: authResult.error },
      { status: authResult.status },
    );
  }

  const githubToken = process.env.GITHUB_TOKEN?.trim();
  if (!githubToken) {
    return NextResponse.json(
      { success: false, error: "Server is missing GITHUB_TOKEN." },
      { status: 500 },
    );
  }

  const username = process.env.GITHUB_USERNAME?.trim() || "Faizan960";
  const topicFilter = process.env.GITHUB_SYNC_TOPIC?.trim().toLowerCase() || "";

  const githubUrl = `https://api.github.com/users/${encodeURIComponent(
    username,
  )}/repos?sort=pushed&per_page=100&type=owner`;

  const ghResponse = await fetch(githubUrl, {
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "faizan-portfolio-github-sync",
    },
    cache: "no-store",
  });

  if (!ghResponse.ok) {
    const errorText = await ghResponse.text();
    return NextResponse.json(
      {
        success: false,
        error: `GitHub API error (${ghResponse.status}): ${errorText.slice(0, 200)}`,
      },
      { status: 502 },
    );
  }

  const repos = (await ghResponse.json()) as GitHubRepo[];

  const eligibleRepos = repos.filter((repo) => {
    if (repo.fork || repo.archived || repo.private) return false;
    const lowerName = repo.name.toLowerCase();
    if (lowerName.includes("personal-portfolio-")) return false;
    if (lowerName === username.toLowerCase()) return false;
    if (lowerName === "gramcare-ai") return false;
    if (topicFilter) {
      const topics = (repo.topics || []).map((t) => t.toLowerCase());
      if (!topics.includes(topicFilter)) return false;
    }
    return true;
  });

  // Load existing projects, skills, technologies, and join tables
  const [projectsRes, skillsRes, techsRes, projTechRes, projSkillRes] = await Promise.all([
    supabaseAdmin.from("projects").select("*"),
    supabaseAdmin.from("skills").select("id, category_id, name, is_visible"),
    supabaseAdmin.from("technologies").select("*"),
    supabaseAdmin.from("project_technologies").select("project_id, technology_id"),
    supabaseAdmin.from("project_skills").select("project_id, skill_id"),
  ]);

  if (projectsRes.error) {
    return NextResponse.json(
      {
        success: false,
        error: `Failed to query existing projects: ${projectsRes.error.message}`,
      },
      { status: 500 },
    );
  }

  const projectsList = (projectsRes.data || []) as ProjectRow[];
  const skillsList = (skillsRes.data || []) as SkillRow[];
  const existingTechs = (techsRes.data || []) as TechRow[];

  const existingProjectTechIds = new Set(
    (projTechRes.data || []).map((r) => `${r.project_id}:${r.technology_id}`),
  );
  const existingProjectSkillIds = new Set(
    (projSkillRes.data || []).map((r) => `${r.project_id}:${r.skill_id}`),
  );

  const byGithubId = new Map<number, ProjectRow>();
  const byGithubUrl = new Map<string, ProjectRow>();
  const usedIds = new Set<string>();
  let maxSortOrder = 0;

  for (const proj of projectsList) {
    usedIds.add(proj.id);
    if (proj.sort_order > maxSortOrder) {
      maxSortOrder = proj.sort_order;
    }
    if (typeof proj.github_repo_id === "number") {
      byGithubId.set(proj.github_repo_id, proj);
    }
    const normUrl = normalizeGithubUrl(proj.github);
    if (normUrl) {
      byGithubUrl.set(normUrl, proj);
    }
  }

  // Enrich repos with /languages & /readme in small batches
  const signalsList: EnrichedRepoSignals[] = [];
  const BATCH_SIZE = 5;
  for (let i = 0; i < eligibleRepos.length; i += BATCH_SIZE) {
    const batch = eligibleRepos.slice(i, i + BATCH_SIZE);
    const batchSignals = await Promise.all(
      batch.map((repo) =>
        fetchRepoSignals(username, repo, githubToken, skillsList, existingTechs),
      ),
    );
    signalsList.push(...batchSignals);
  }

  const nowIso = new Date().toISOString();
  const upsertPayloads: ProjectInsert[] = [];
  const linkedTargets: { projectId: string; signals: EnrichedRepoSignals }[] = [];
  let createdCount = 0;
  let updatedCount = 0;

  for (const signals of signalsList) {
    const { repo, readmeSummary, inferredCategory, generatedDetail } = signals;
    const existing =
      byGithubId.get(repo.id) || byGithubUrl.get(normalizeGithubUrl(repo.html_url));
    const liveUrl = repo.homepage?.trim() || null;
    const bestSummary = repo.description?.trim() || readmeSummary || null;

    if (existing) {
      const shouldUpgradeCategory =
        !existing.category || GENERIC_CATEGORIES.has(existing.category.trim().toLowerCase());
      const shouldUpgradeSummary =
        !existing.summary || existing.summary.startsWith("GitHub repository:");
      const nextDetail = isEmptyDetail(existing.detail)
        ? generatedDetail
        : existing.detail;

      upsertPayloads.push({
        id: existing.id,
        index: existing.index,
        name: existing.name,
        full_title: existing.full_title,
        category: shouldUpgradeCategory ? inferredCategory : existing.category,
        summary:
          shouldUpgradeSummary && bestSummary
            ? bestSummary
            : repo.description?.trim() || existing.summary,
        featured: existing.featured,
        status: existing.status,
        visibility: repo.private ? "private" : "public",
        is_published: existing.is_published,
        github: repo.html_url,
        live_url: liveUrl || existing.live_url,
        image: existing.image,
        detail: nextDetail,
        sort_order: existing.sort_order,
        github_repo_id: repo.id,
        github_synced_at: nowIso,
        updated_at: nowIso,
      });
      linkedTargets.push({ projectId: existing.id, signals });
      updatedCount += 1;
    } else {
      const baseSlug = slugifyId(repo.name) || `repo-${repo.id}`;
      let projectId = baseSlug;
      if (usedIds.has(projectId)) {
        projectId = `${baseSlug}-${repo.id}`;
      }
      usedIds.add(projectId);

      maxSortOrder += 1;
      const summary = bestSummary || `GitHub repository: ${repo.name}`;

      upsertPayloads.push({
        id: projectId,
        index: String(maxSortOrder).padStart(2, "0"),
        name: repo.name,
        full_title: null,
        category: inferredCategory,
        summary,
        featured: false,
        status: null,
        visibility: "public",
        is_published: true,
        github: repo.html_url,
        live_url: liveUrl,
        image: null,
        detail: generatedDetail,
        sort_order: maxSortOrder,
        github_repo_id: repo.id,
        github_synced_at: nowIso,
        updated_at: nowIso,
      });
      linkedTargets.push({ projectId, signals });
      createdCount += 1;
    }
  }

  let totalTechLinksAdded = 0;
  let totalSkillLinksAdded = 0;

  if (upsertPayloads.length > 0) {
    const { error: upsertErr } = await supabaseAdmin
      .from("projects")
      .upsert(upsertPayloads, { onConflict: "github_repo_id" });

    if (upsertErr) {
      return NextResponse.json(
        { success: false, error: `Failed to upsert projects: ${upsertErr.message}` },
        { status: 500 },
      );
    }

    for (const target of linkedTargets) {
      const res = await linkProjectTechnologiesAndSkills(
        supabaseAdmin,
        target.projectId,
        target.signals,
        existingTechs,
        existingProjectTechIds,
        existingProjectSkillIds,
      );
      totalTechLinksAdded += res.techsLinked;
      totalSkillLinksAdded += res.skillsLinked;
    }
  }

  return NextResponse.json({
    success: true,
    mode: authResult.mode,
    synced: upsertPayloads.length,
    created: createdCount,
    updated: updatedCount,
    techLinksAdded: totalTechLinksAdded,
    skillLinksAdded: totalSkillLinksAdded,
    skipped: repos.length - eligibleRepos.length,
    syncedAt: nowIso,
  });
}

export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}

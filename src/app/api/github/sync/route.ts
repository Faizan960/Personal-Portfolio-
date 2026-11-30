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

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\+\+/g, "cpp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
): Promise<{ authorized: true; mode: "cron" | "admin" } | { authorized: false; status: number; error: string }> {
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

async function seedNewProjectTechnologies(
  supabaseAdmin: SupabaseClient<Database>,
  projectId: string,
  repo: GitHubRepo,
): Promise<void> {
  const rawNames = [repo.language, ...(repo.topics || [])]
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);

  if (rawNames.length === 0) return;

  const { data: existingTechs } = await supabaseAdmin.from("technologies").select("*");
  const byNormalized = new Map(
    (existingTechs || []).map((t) => [t.normalized_name.toLowerCase(), t.id]),
  );
  const byName = new Map(
    (existingTechs || []).map((t) => [t.name.toLowerCase(), t.id]),
  );

  const resolvedTechIds: string[] = [];
  for (const rawName of rawNames) {
    const norm = slugifyId(rawName);
    if (!norm) continue;

    let techId = byName.get(rawName.toLowerCase()) || byNormalized.get(norm);
    if (!techId) {
      techId = norm;
      const { error: techErr } = await supabaseAdmin.from("technologies").upsert(
        {
          id: techId,
          name: rawName,
          normalized_name: norm,
          is_visible: true,
        },
        { onConflict: "id" },
      );
      if (techErr) continue;
      byNormalized.set(norm, techId);
      byName.set(rawName.toLowerCase(), techId);
    }

    if (!resolvedTechIds.includes(techId)) {
      resolvedTechIds.push(techId);
    }
  }

  if (resolvedTechIds.length > 0) {
    const ptRows = resolvedTechIds.map((tid, idx) => ({
      project_id: projectId,
      technology_id: tid,
      sort_order: idx + 1,
    }));
    await supabaseAdmin
      .from("project_technologies")
      .upsert(ptRows, { onConflict: "project_id,technology_id" });
  }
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
    if (repo.name.toLowerCase().includes("personal-portfolio-")) return false;
    if (topicFilter) {
      const topics = (repo.topics || []).map((t) => t.toLowerCase());
      if (!topics.includes(topicFilter)) return false;
    }
    return true;
  });

  const { data: existingProjects, error: fetchErr } = await supabaseAdmin
    .from("projects")
    .select("*");

  if (fetchErr) {
    return NextResponse.json(
      { success: false, error: `Failed to query existing projects: ${fetchErr.message}` },
      { status: 500 },
    );
  }

  const projectsList = (existingProjects || []) as ProjectRow[];
  const byGithubId = new Map<number, ProjectRow>();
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
  }

  const nowIso = new Date().toISOString();
  const upsertPayloads: ProjectInsert[] = [];
  const newlyCreatedRepos: { projectId: string; repo: GitHubRepo }[] = [];
  let createdCount = 0;
  let updatedCount = 0;

  for (const repo of eligibleRepos) {
    const existing = byGithubId.get(repo.id);
    const liveUrl = repo.homepage?.trim() || null;

    if (existing) {
      // Preserve manual admin edits (case study detail, featured flag, category,
      // custom name/full_title, status, is_published, sort_order, Tech City links).
      upsertPayloads.push({
        id: existing.id,
        index: existing.index,
        name: existing.name,
        full_title: existing.full_title,
        category: existing.category,
        summary: repo.description?.trim() || existing.summary,
        featured: existing.featured,
        status: existing.status,
        visibility: repo.private ? "private" : "public",
        is_published: existing.is_published,
        github: repo.html_url,
        live_url: liveUrl || existing.live_url,
        image: existing.image,
        detail: existing.detail,
        sort_order: existing.sort_order,
        github_repo_id: repo.id,
        github_synced_at: nowIso,
        updated_at: nowIso,
      });
      updatedCount += 1;
    } else {
      const baseSlug = slugifyId(repo.name) || `repo-${repo.id}`;
      let projectId = baseSlug;
      if (usedIds.has(projectId)) {
        projectId = `${baseSlug}-${repo.id}`;
      }
      usedIds.add(projectId);

      maxSortOrder += 1;
      const category =
        repo.language?.trim() || repo.topics?.[0]?.trim() || "Software";
      const summary =
        repo.description?.trim() || `GitHub repository: ${repo.name}`;

      upsertPayloads.push({
        id: projectId,
        index: String(maxSortOrder).padStart(2, "0"),
        name: repo.name,
        full_title: null,
        category,
        summary,
        featured: false,
        status: null,
        visibility: "public",
        is_published: true,
        github: repo.html_url,
        live_url: liveUrl,
        image: null,
        detail: createEmptyProjectDetail(),
        sort_order: maxSortOrder,
        github_repo_id: repo.id,
        github_synced_at: nowIso,
        updated_at: nowIso,
      });
      newlyCreatedRepos.push({ projectId, repo });
      createdCount += 1;
    }
  }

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

    for (const item of newlyCreatedRepos) {
      await seedNewProjectTechnologies(supabaseAdmin, item.projectId, item.repo);
    }
  }

  return NextResponse.json({
    success: true,
    mode: authResult.mode,
    synced: upsertPayloads.length,
    created: createdCount,
    updated: updatedCount,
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

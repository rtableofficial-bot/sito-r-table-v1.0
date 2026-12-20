import fs from "node:fs";
import path from "node:path";
import { getEnv } from "@/lib/studio-auth";
import type {
  Campaign,
  CampaignTaxonomy,
  ProjectItem,
  TavolaContent,
  ToolItem,
} from "@/types/content";

export type StorageMode = "local" | "github";
export type StudioChapterFile =
  | "campaigns"
  | "campaign-taxonomy"
  | "tools"
  | "projects"
  | "tavola";

const CHAPTER_PATHS: Record<StudioChapterFile, string> = {
  campaigns: "src/data/campaigns.json",
  "campaign-taxonomy": "src/data/campaign-taxonomy.json",
  tools: "src/data/tools.json",
  projects: "src/data/projects.json",
  tavola: "src/data/tavola.json",
};

const ALLOWED_COVER_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const ALLOWED_DOWNLOAD_EXTS = new Set([
  ".pdf",
  ".zip",
  ".json",
  ".txt",
  ".md",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function getStorageMode(): StorageMode {
  if (getEnv("STUDIO_USE_GITHUB") === "true") return "github";
  if (process.env.NODE_ENV !== "development") return "github";
  return "local";
}

function getGitHubConfig() {
  const token = getEnv("GITHUB_TOKEN");
  const owner = getEnv("GITHUB_OWNER") || "rtableofficial-bot";
  const repo = getEnv("GITHUB_REPO") || "sito-r-table-v1.0";
  const branch = getEnv("GITHUB_BRANCH") || "main";
  if (!token) {
    throw new Error(
      "GITHUB_TOKEN non configurato nelle Environment Variables di Netlify. Aggiungilo per abilitare il salvataggio online."
    );
  }
  return { token, owner, repo, branch };
}

async function ghFetch<T = unknown>(
  endpoint: string,
  init: RequestInit = {}
): Promise<T> {
  const { token, owner, repo } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}${endpoint}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "r-table-studio",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(
      `[studio-github] API ${res.status} on ${endpoint}:`,
      errText.slice(0, 400)
    );
    throw new Error(`GitHub API ${res.status}: ${errText.slice(0, 220)}`);
  }
  return (await res.json()) as T;
}

interface RepoFileChange {
  path: string;
  content?: string;
  encoding?: "utf-8" | "base64";
  delete?: boolean;
}

async function commitChangesToGitHub(
  changes: RepoFileChange[],
  message: string
): Promise<{ commitSha: string; commitUrl: string }> {
  const { owner, repo, branch } = getGitHubConfig();

  const ref = await ghFetch<{ object: { sha: string } }>(
    `/git/ref/heads/${encodeURIComponent(branch)}`
  );
  const headCommitSha = ref.object.sha;

  const headCommit = await ghFetch<{ tree: { sha: string } }>(
    `/git/commits/${headCommitSha}`
  );
  const baseTreeSha = headCommit.tree.sha;

  const existingTree = await ghFetch<{
    tree: Array<{ path: string; type: string }>;
  }>(`/git/trees/${baseTreeSha}?recursive=1`);
  const existingPaths = new Set(existingTree.tree.map((t) => t.path));

  const treeEntries: Array<{
    path: string;
    mode: string;
    type: string;
    sha: string | null;
  }> = [];

  for (const change of changes) {
    if (change.delete) {
      if (existingPaths.has(change.path)) {
        treeEntries.push({
          path: change.path,
          mode: "100644",
          type: "blob",
          sha: null,
        });
      }
      continue;
    }

    const blob = await ghFetch<{ sha: string }>("/git/blobs", {
      method: "POST",
      body: JSON.stringify({
        content: change.content ?? "",
        encoding: change.encoding ?? "utf-8",
      }),
    });

    treeEntries.push({
      path: change.path,
      mode: "100644",
      type: "blob",
      sha: blob.sha,
    });
  }

  if (treeEntries.length === 0) {
    return {
      commitSha: headCommitSha,
      commitUrl: `https://github.com/${owner}/${repo}/commit/${headCommitSha}`,
    };
  }

  const newTree = await ghFetch<{ sha: string }>("/git/trees", {
    method: "POST",
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  });

  const newCommit = await ghFetch<{ sha: string }>("/git/commits", {
    method: "POST",
    body: JSON.stringify({
      message,
      tree: newTree.sha,
      parents: [headCommitSha],
    }),
  });

  await ghFetch(`/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: newCommit.sha, force: false }),
  });

  return {
    commitSha: newCommit.sha,
    commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommit.sha}`,
  };
}

function applyLocalChanges(changes: RepoFileChange[]) {
  const root = process.cwd();
  for (const ch of changes) {
    const full = path.join(/*turbopackIgnore: true*/ root, ...ch.path.split("/"));
    if (ch.delete) {
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } else {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      if (ch.encoding === "base64") {
        fs.writeFileSync(full, Buffer.from(ch.content || "", "base64"));
      } else {
        fs.writeFileSync(full, ch.content || "", "utf8");
      }
    }
  }
}

function readLocalJson<T>(relPath: string, fallback: T): T {
  const full = path.join(/*turbopackIgnore: true*/ process.cwd(), ...relPath.split("/"));
  if (!fs.existsSync(full)) return fallback;
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

function listLocalPublicFiles(folder: "covers" | "downloads", allowed: Set<string>): string[] {
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => allowed.has(path.extname(f).toLowerCase()))
    .map((f) => `/${folder}/${f}`);
}

export async function loadAllStudioData(): Promise<{
  mode: StorageMode;
  campaigns: Campaign[];
  campaignTaxonomy: CampaignTaxonomy;
  tools: ToolItem[];
  projects: ProjectItem[];
  tavola: TavolaContent;
  covers: string[];
  downloads: string[];
}> {
  const mode = getStorageMode();

  const defaultTaxonomy: CampaignTaxonomy = {
    statuses: [
      { label: "In corso", variant: "aether-live" },
      { label: "Conclusa", variant: "gold-done" },
      { label: "In arrivo", variant: "arcane-upcoming" },
    ],
    atmosphereSystemTags: [],
  };

  if (mode === "local") {
    return {
      mode,
      campaigns: readLocalJson<Campaign[]>(CHAPTER_PATHS.campaigns, []),
      campaignTaxonomy: readLocalJson<CampaignTaxonomy>(
        CHAPTER_PATHS["campaign-taxonomy"],
        defaultTaxonomy
      ),
      tools: readLocalJson<ToolItem[]>(CHAPTER_PATHS.tools, []),
      projects: readLocalJson<ProjectItem[]>(CHAPTER_PATHS.projects, []),
      tavola: readLocalJson<TavolaContent>(
        CHAPTER_PATHS.tavola,
        {} as TavolaContent
      ),
      covers: listLocalPublicFiles("covers", ALLOWED_COVER_EXTS),
      downloads: listLocalPublicFiles("downloads", ALLOWED_DOWNLOAD_EXTS),
    };
  }

  // GitHub mode
  const { branch } = getGitHubConfig();
  const ref = await ghFetch<{ object: { sha: string } }>(
    `/git/ref/heads/${encodeURIComponent(branch)}`
  );
  const commit = await ghFetch<{ tree: { sha: string } }>(
    `/git/commits/${ref.object.sha}`
  );
  const treeResp = await ghFetch<{
    tree: Array<{ path: string; sha: string; type: string }>;
  }>(`/git/trees/${commit.tree.sha}?recursive=1`);

  const blobEntries = treeResp.tree.filter((t) => t.type === "blob");
  const findBlob = (p: string) => blobEntries.find((b) => b.path === p);

  const fetchBlobUtf8 = async (sha: string) => {
    const blob = await ghFetch<{ content: string; encoding: string }>(
      `/git/blobs/${sha}`
    );
    return Buffer.from(blob.content.replace(/\n/g, ""), "base64").toString(
      "utf8"
    );
  };

  const readGhJson = async <T>(relPath: string, fallback: T): Promise<T> => {
    const node = findBlob(relPath);
    if (!node) return fallback;
    const raw = await fetchBlobUtf8(node.sha);
    return JSON.parse(raw) as T;
  };

  const [campaigns, campaignTaxonomy, tools, projects, tavola] =
    await Promise.all([
      readGhJson<Campaign[]>(CHAPTER_PATHS.campaigns, []),
      readGhJson<CampaignTaxonomy>(
        CHAPTER_PATHS["campaign-taxonomy"],
        defaultTaxonomy
      ),
      readGhJson<ToolItem[]>(CHAPTER_PATHS.tools, []),
      readGhJson<ProjectItem[]>(CHAPTER_PATHS.projects, []),
      readGhJson<TavolaContent>(CHAPTER_PATHS.tavola, {} as TavolaContent),
    ]);

  const covers = blobEntries
    .filter((b) => b.path.startsWith("public/covers/"))
    .map((b) => "/" + b.path.replace(/^public\//, ""))
    .filter((p) => ALLOWED_COVER_EXTS.has(path.extname(p).toLowerCase()));

  const downloads = blobEntries
    .filter((b) => b.path.startsWith("public/downloads/"))
    .map((b) => "/" + b.path.replace(/^public\//, ""))
    .filter((p) => ALLOWED_DOWNLOAD_EXTS.has(path.extname(p).toLowerCase()));

  return {
    mode,
    campaigns,
    campaignTaxonomy,
    tools,
    projects,
    tavola,
    covers,
    downloads,
  };
}

export async function saveChaptersBatch(params: {
  updates: Array<{ chapter: StudioChapterFile; data: unknown }>;
  commitLabel?: string;
}) {
  if (!Array.isArray(params.updates) || params.updates.length === 0) {
    throw new Error("Nessun dato da salvare.");
  }

  const changes: RepoFileChange[] = [];
  for (const item of params.updates) {
    const relPath = CHAPTER_PATHS[item.chapter];
    if (!relPath) {
      throw new Error(`Capitolo non valido: ${String(item.chapter)}`);
    }

    if (
      (item.chapter === "campaigns" ||
        item.chapter === "tools" ||
        item.chapter === "projects") &&
      !Array.isArray(item.data)
    ) {
      throw new Error("Formato dati non valido: attesa una lista.");
    }

    if (
      (item.chapter === "campaign-taxonomy" || item.chapter === "tavola") &&
      (typeof item.data !== "object" ||
        item.data === null ||
        Array.isArray(item.data))
    ) {
      throw new Error("Formato dati non valido: atteso un oggetto.");
    }

    changes.push({
      path: relPath,
      content: JSON.stringify(item.data, null, 2) + "\n",
      encoding: "utf-8",
    });
  }

  const storageMode = getStorageMode();
  if (storageMode === "local") {
    applyLocalChanges(changes);
    return {
      ok: true,
      mode: storageMode,
      chapters: params.updates.map((u) => u.chapter),
    };
  }

  const msg =
    params.commitLabel?.trim() ||
    `studio: update ${params.updates.map((u) => u.chapter).join(" + ")}`;
  const commit = await commitChangesToGitHub(changes, msg);
  return {
    ok: true,
    mode: storageMode,
    chapters: params.updates.map((u) => u.chapter),
    ...commit,
  };
}

export async function saveChapterData(params: {
  chapter: StudioChapterFile;
  data: unknown;
  commitLabel?: string;
}) {
  const result = await saveChaptersBatch({
    updates: [{ chapter: params.chapter, data: params.data }],
    commitLabel: params.commitLabel,
  });
  return { ...result, chapter: params.chapter };
}

export async function saveUploadedAsset(params: {
  filename: string;
  dataUrl: string;
  folder: "covers" | "downloads";
}) {
  const folder = params.folder === "downloads" ? "downloads" : "covers";
  const allowed =
    folder === "downloads" ? ALLOWED_DOWNLOAD_EXTS : ALLOWED_COVER_EXTS;
  const maxMb = folder === "downloads" ? 15 : 8;

  const ext = path
    .extname(params.filename || (folder === "covers" ? "cover.png" : "file.pdf"))
    .toLowerCase();
  if (!allowed.has(ext)) {
    throw new Error(
      folder === "covers"
        ? "Formato immagine non supportato (usa png, jpg, webp, svg)"
        : "Formato file non supportato (usa pdf, zip, json, txt, md o immagini)"
    );
  }

  const base =
    slugify(path.basename(params.filename || "asset", ext)) ||
    `asset-${Date.now()}`;
  const safeFile = `${base}-${Date.now().toString(36).slice(-4)}${ext}`;
  const match = String(params.dataUrl || "").match(/^data:[^;]+;base64,(.+)$/);
  if (!match) throw new Error("Payload file non valido");

  const rawBase64 = match[1];
  const byteSize = Math.ceil((rawBase64.length * 3) / 4);
  if (byteSize > maxMb * 1024 * 1024) {
    throw new Error(`File troppo grande (massimo ${maxMb} MB)`);
  }

  const repoPath = `public/${folder}/${safeFile}`;
  const publicUrl = `/${folder}/${safeFile}`;

  const changes: RepoFileChange[] = [
    {
      path: repoPath,
      content: rawBase64,
      encoding: "base64",
    },
  ];

  const storageMode = getStorageMode();
  if (storageMode === "local") {
    applyLocalChanges(changes);
    return { ok: true, mode: storageMode, url: publicUrl, filename: safeFile };
  }

  const commit = await commitChangesToGitHub(
    changes,
    `studio: upload ${folder}/${safeFile}`
  );
  return {
    ok: true,
    mode: storageMode,
    url: publicUrl,
    filename: safeFile,
    ...commit,
  };
}

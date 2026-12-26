import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { SiteContent, LinkIcon, ToolKind } from "@/data/items";
import type { LocalizedText } from "@/lib/i18n";
import { isSafeEmbedUrl, isSafeHttpUrl } from "@/lib/urlSafety";

const CONTENT_REPO_PATH = "src/data/content.json";
const LOCAL_CONTENT_PATH = path.join(process.cwd(), CONTENT_REPO_PATH);

const VALID_LINK_ICONS: LinkIcon[] = ["instagram", "linkedin", "github", "email"];
const VALID_TOOL_KINDS: ToolKind[] = ["builtin", "external", "embed"];
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const GITHUB_NAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const MAX_ITEMS_PER_LIST = 100;
const MAX_TAGS_PER_PROJECT = 20;
const MAX_TEXT_LENGTH = 2000;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class StorageError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "StorageError";
    this.status = status;
  }
}

function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = (process.env.GITHUB_OWNER || "KantoshK").trim();
  const repo = (process.env.GITHUB_REPO || "kagankacar-site").trim();
  const branch = (process.env.GITHUB_BRANCH || "main").trim();
  if (!GITHUB_NAME_REGEX.test(owner) || !GITHUB_NAME_REGEX.test(repo)) {
    throw new StorageError("Invalid GitHub repository configuration.");
  }
  return { token, owner, repo, branch };
}

export function getStorageMode(): "github" | "local" {
  return process.env.GITHUB_TOKEN?.trim() ? "github" : "local";
}

function sanitizeLocalized(input: unknown, fieldName: string, requireEn = true): LocalizedText {
  if (!input || typeof input !== "object") {
    throw new ValidationError(`Invalid localized text for "${fieldName}".`);
  }
  const obj = input as Record<string, unknown>;
  const en = typeof obj.en === "string" ? obj.en.trim().slice(0, MAX_TEXT_LENGTH) : "";
  const tr = typeof obj.tr === "string" ? obj.tr.trim().slice(0, MAX_TEXT_LENGTH) : "";
  const de = typeof obj.de === "string" ? obj.de.trim().slice(0, MAX_TEXT_LENGTH) : "";
  if (requireEn && !en) {
    throw new ValidationError(`English text is required for "${fieldName}".`);
  }
  return {
    en,
    tr: tr || en,
    de: de || en,
  };
}

export function validateSiteContent(raw: unknown): SiteContent {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ValidationError("Invalid payload.");
  }
  const data = raw as Record<string, unknown>;

  if (!data.site || typeof data.site !== "object" || Array.isArray(data.site)) {
    throw new ValidationError("Missing site configuration.");
  }
  const rawSite = data.site as Record<string, unknown>;
  const siteName =
    typeof rawSite.name === "string" ? rawSite.name.trim().slice(0, 120) : "";
  const siteUrl =
    typeof rawSite.url === "string" ? rawSite.url.trim().slice(0, 256) : "";
  if (!siteName) throw new ValidationError("Site name is required.");
  if (!isSafeHttpUrl(siteUrl)) {
    throw new ValidationError("Site URL must be a valid http(s) URL.");
  }

  const site = {
    name: siteName,
    url: siteUrl,
    description: sanitizeLocalized(rawSite.description, "site.description"),
    intro: sanitizeLocalized(rawSite.intro, "site.intro"),
    currently: rawSite.currently
      ? sanitizeLocalized(rawSite.currently, "site.currently", false)
      : { en: "", tr: "", de: "" },
  };

  if (!Array.isArray(data.projects)) {
    throw new ValidationError("Projects must be a list.");
  }
  if (data.projects.length > MAX_ITEMS_PER_LIST) {
    throw new ValidationError(`Projects list exceeds maximum of ${MAX_ITEMS_PER_LIST}.`);
  }

  const seenProjectIds = new Set<string>();
  const projects = data.projects.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`Project #${idx + 1} is invalid.`);
    }
    const p = item as Record<string, unknown>;
    const title = sanitizeLocalized(p.title, `projects[${idx}].title`);
    const description = sanitizeLocalized(p.description, `projects[${idx}].description`);
    const tags = Array.isArray(p.tags)
      ? p.tags
          .filter((t): t is string => typeof t === "string")
          .map((t) => t.trim().slice(0, 48))
          .filter(Boolean)
          .slice(0, MAX_TAGS_PER_PROJECT)
      : [];
    const demo = typeof p.demo === "string" ? p.demo.trim() : "";
    const repo = typeof p.repo === "string" ? p.repo.trim() : "";
    if (demo && !isSafeHttpUrl(demo)) {
      throw new ValidationError(`Project "${title.en}" has an invalid Demo URL.`);
    }
    if (repo && !isSafeHttpUrl(repo)) {
      throw new ValidationError(`Project "${title.en}" has an invalid Repository URL.`);
    }

    const rawId =
      typeof p.id === "string" && p.id.trim()
        ? p.id.trim().toLowerCase()
        : title.en
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `project-${idx + 1}`;
    const normalizedId = rawId
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    let uniqueId = normalizedId && SLUG_REGEX.test(normalizedId) ? normalizedId : `project-${idx + 1}`;
    if (seenProjectIds.has(uniqueId)) {
      uniqueId = `${uniqueId}-${idx + 1}`;
    }
    seenProjectIds.add(uniqueId);

    return {
      id: uniqueId,
      title,
      description,
      tags,
      ...(demo ? { demo } : {}),
      ...(repo ? { repo } : {}),
    };
  });

  if (!Array.isArray(data.tools)) {
    throw new ValidationError("Tools must be a list.");
  }
  if (data.tools.length > MAX_ITEMS_PER_LIST) {
    throw new ValidationError(`Tools list exceeds maximum of ${MAX_ITEMS_PER_LIST}.`);
  }

  const seenSlugs = new Set<string>();
  const tools = data.tools.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`Tool #${idx + 1} is invalid.`);
    }
    const t = item as Record<string, unknown>;
    const slug = typeof t.slug === "string" ? t.slug.trim().toLowerCase() : "";
    if (!slug || slug.length > 64 || !SLUG_REGEX.test(slug)) {
      throw new ValidationError(
        `Tool #${idx + 1} slug "${slug}" must use lowercase letters, numbers, and hyphens only.`
      );
    }
    if (seenSlugs.has(slug)) {
      throw new ValidationError(`Duplicate tool slug "${slug}".`);
    }
    seenSlugs.add(slug);

    const title = sanitizeLocalized(t.title, `tools[${idx}].title`);
    const description = sanitizeLocalized(t.description, `tools[${idx}].description`);
    const kind: ToolKind = VALID_TOOL_KINDS.includes(t.kind as ToolKind)
      ? (t.kind as ToolKind)
      : "builtin";
    const url = typeof t.url === "string" ? t.url.trim() : "";

    if (kind === "external" && !isSafeHttpUrl(url)) {
      throw new ValidationError(`External tool "${title.en}" requires a valid http(s) URL.`);
    }
    if (kind === "embed" && !isSafeEmbedUrl(url, siteUrl)) {
      throw new ValidationError(
        `Embedded tool "${title.en}" requires a cross-origin https:// URL.`
      );
    }
    const hidden = Boolean(t.hidden);

    return {
      slug,
      title,
      description,
      kind,
      ...(kind !== "builtin" && url ? { url } : {}),
      ...(hidden ? { hidden: true } : {}),
    };
  });

  if (!Array.isArray(data.links)) {
    throw new ValidationError("Links must be a list.");
  }
  if (data.links.length > MAX_ITEMS_PER_LIST) {
    throw new ValidationError(`Links list exceeds maximum of ${MAX_ITEMS_PER_LIST}.`);
  }

  const links = data.links.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`Link #${idx + 1} is invalid.`);
    }
    const l = item as Record<string, unknown>;
    const label = typeof l.label === "string" ? l.label.trim().slice(0, 80) : "";
    const handle = typeof l.handle === "string" ? l.handle.trim().slice(0, 120) : "";
    const href = typeof l.href === "string" ? l.href.trim() : "";
    const icon: LinkIcon = VALID_LINK_ICONS.includes(l.icon as LinkIcon)
      ? (l.icon as LinkIcon)
      : "github";
    if (!label) throw new ValidationError(`Link #${idx + 1} requires a label.`);
    if (!isSafeHttpUrl(href, { allowMailto: true })) {
      throw new ValidationError(`Link "${label}" has an invalid URL.`);
    }
    return { label, handle, href, icon };
  });

  return { site, projects, tools, links };
}

export async function readSiteContent(): Promise<{
  content: SiteContent;
  storage: "github" | "local";
  sha?: string;
}> {
  const { token, owner, repo, branch } = getGitHubConfig();

  if (token) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${CONTENT_REPO_PATH}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("[contentStorage] GitHub read failed:", res.status, errBody.slice(0, 300));
      throw new StorageError(`Failed to read site content from GitHub (${res.status}).`, 502);
    }

    const data = (await res.json()) as { content: string; encoding: string; sha?: string };
    const decoded = Buffer.from(data.content, "base64").toString("utf8");
    const parsed = JSON.parse(decoded) as SiteContent;
    return { content: parsed, storage: "github", sha: data.sha };
  }

  try {
    const raw = await fs.readFile(LOCAL_CONTENT_PATH, "utf8");
    return { content: JSON.parse(raw) as SiteContent, storage: "local" };
  } catch (err) {
    console.error("[contentStorage] Local read failed:", err);
    throw new StorageError("Failed to read local site content.", 500);
  }
}

const FIXED_COMMIT_MESSAGE = "Update site content via admin panel";

export async function saveSiteContent(
  content: SiteContent,
  expectedSha?: string
): Promise<{ storage: "github" | "local"; commitUrl?: string; sha?: string }> {
  const validated = validateSiteContent(content);
  const formattedJson = `${JSON.stringify(validated, null, 2)}\n`;
  const { token, owner, repo, branch } = getGitHubConfig();

  if (token) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${CONTENT_REPO_PATH}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    };

    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!getRes.ok) {
      const errBody = await getRes.text().catch(() => "");
      console.error("[contentStorage] GitHub SHA lookup failed:", getRes.status, errBody.slice(0, 300));
      throw new StorageError(`Failed to check repository state (${getRes.status}).`, 502);
    }
    const existing = (await getRes.json()) as { sha: string };

    if (expectedSha && /^[a-f0-9]{40}$/i.test(expectedSha) && existing.sha !== expectedSha) {
      throw new StorageError(
        "Site content was updated elsewhere since you opened the editor. Reload to avoid overwriting changes.",
        409
      );
    }

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        message: FIXED_COMMIT_MESSAGE,
        content: Buffer.from(formattedJson, "utf8").toString("base64"),
        sha: existing.sha,
        branch,
      }),
    });

    if (!putRes.ok) {
      const errBody = await putRes.text().catch(() => "");
      console.error("[contentStorage] GitHub commit failed:", putRes.status, errBody.slice(0, 300));
      throw new StorageError(
        putRes.status === 409
          ? "Concurrent edit conflict. Please reload and try again."
          : `Failed to commit changes to GitHub (${putRes.status}).`,
        putRes.status === 409 ? 409 : 502
      );
    }

    const result = (await putRes.json()) as {
      commit?: { html_url?: string };
      content?: { sha?: string };
    };
    return {
      storage: "github",
      commitUrl: result.commit?.html_url,
      sha: result.content?.sha,
    };
  }

  if (process.env.NODE_ENV === "production") {
    throw new StorageError("GitHub storage is not configured on this deployment.", 503);
  }

  try {
    await fs.writeFile(LOCAL_CONTENT_PATH, formattedJson, "utf8");
    return { storage: "local" };
  } catch (err) {
    console.error("[contentStorage] Local write failed:", err);
    throw new StorageError("Failed to write local site content.", 500);
  }
}

import fs from "node:fs/promises";
import path from "node:path";
import type { SiteContent, LinkIcon, ToolKind } from "@/data/items";
import type { LocalizedText } from "@/lib/i18n";

const CONTENT_REPO_PATH = "src/data/content.json";
const LOCAL_CONTENT_PATH = path.join(process.cwd(), CONTENT_REPO_PATH);

const VALID_LINK_ICONS: LinkIcon[] = ["instagram", "linkedin", "github", "email"];
const VALID_TOOL_KINDS: ToolKind[] = ["builtin", "external", "embed"];
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = (process.env.GITHUB_OWNER || "KantoshK").trim();
  const repo = (process.env.GITHUB_REPO || "kagankacar-site").trim();
  const branch = (process.env.GITHUB_BRANCH || "main").trim();
  return { token, owner, repo, branch };
}

export function getStorageMode(): "github" | "local" {
  return getGitHubConfig().token ? "github" : "local";
}

function isSafeUrl(url: string, allowMailto = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return true;
    if (allowMailto && parsed.protocol === "mailto:") return true;
    return false;
  } catch {
    return false;
  }
}

function sanitizeLocalized(input: unknown, fieldName: string, requireEn = true): LocalizedText {
  if (!input || typeof input !== "object") {
    throw new Error(`Invalid localized text for "${fieldName}".`);
  }
  const obj = input as Record<string, unknown>;
  const en = typeof obj.en === "string" ? obj.en.trim() : "";
  const tr = typeof obj.tr === "string" ? obj.tr.trim() : "";
  const de = typeof obj.de === "string" ? obj.de.trim() : "";
  if (requireEn && !en) {
    throw new Error(`English text is required for "${fieldName}".`);
  }
  return {
    en,
    tr: tr || en,
    de: de || en,
  };
}

export function validateSiteContent(raw: unknown): SiteContent {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid payload.");
  }
  const data = raw as Record<string, unknown>;

  if (!data.site || typeof data.site !== "object") {
    throw new Error("Missing site configuration.");
  }
  const rawSite = data.site as Record<string, unknown>;
  const siteName = typeof rawSite.name === "string" ? rawSite.name.trim() : "";
  const siteUrl = typeof rawSite.url === "string" ? rawSite.url.trim() : "";
  if (!siteName) throw new Error("Site name is required.");
  if (!siteUrl || !isSafeUrl(siteUrl)) throw new Error("Site URL must be a valid http(s) URL.");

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
    throw new Error("Projects must be a list.");
  }
  const projects = data.projects.map((item, idx) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Project #${idx + 1} is invalid.`);
    }
    const p = item as Record<string, unknown>;
    const title = sanitizeLocalized(p.title, `projects[${idx}].title`);
    const description = sanitizeLocalized(p.description, `projects[${idx}].description`);
    const tags = Array.isArray(p.tags)
      ? p.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];
    const demo = typeof p.demo === "string" ? p.demo.trim() : "";
    const repo = typeof p.repo === "string" ? p.repo.trim() : "";
    if (demo && !isSafeUrl(demo)) {
      throw new Error(`Project "${title.en}" has an invalid Demo URL.`);
    }
    if (repo && !isSafeUrl(repo)) {
      throw new Error(`Project "${title.en}" has an invalid Repository URL.`);
    }
    const id =
      typeof p.id === "string" && p.id.trim()
        ? p.id.trim()
        : title.en
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `project-${idx + 1}`;
    return {
      id,
      title,
      description,
      tags,
      ...(demo ? { demo } : {}),
      ...(repo ? { repo } : {}),
    };
  });

  if (!Array.isArray(data.tools)) {
    throw new Error("Tools must be a list.");
  }
  const seenSlugs = new Set<string>();
  const tools = data.tools.map((item, idx) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Tool #${idx + 1} is invalid.`);
    }
    const t = item as Record<string, unknown>;
    const slug = typeof t.slug === "string" ? t.slug.trim().toLowerCase() : "";
    if (!slug || !SLUG_REGEX.test(slug)) {
      throw new Error(
        `Tool #${idx + 1} slug "${slug}" must use lowercase letters, numbers, and hyphens only.`
      );
    }
    if (seenSlugs.has(slug)) {
      throw new Error(`Duplicate tool slug "${slug}".`);
    }
    seenSlugs.add(slug);

    const title = sanitizeLocalized(t.title, `tools[${idx}].title`);
    const description = sanitizeLocalized(t.description, `tools[${idx}].description`);
    const kind: ToolKind = VALID_TOOL_KINDS.includes(t.kind as ToolKind)
      ? (t.kind as ToolKind)
      : "builtin";
    const url = typeof t.url === "string" ? t.url.trim() : "";
    if ((kind === "external" || kind === "embed") && (!url || !isSafeUrl(url))) {
      throw new Error(`Tool "${title.en}" requires a valid http(s) URL.`);
    }
    const hidden = Boolean(t.hidden);

    return {
      slug,
      title,
      description,
      kind,
      ...(url ? { url } : {}),
      ...(hidden ? { hidden: true } : {}),
    };
  });

  if (!Array.isArray(data.links)) {
    throw new Error("Links must be a list.");
  }
  const links = data.links.map((item, idx) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Link #${idx + 1} is invalid.`);
    }
    const l = item as Record<string, unknown>;
    const label = typeof l.label === "string" ? l.label.trim() : "";
    const handle = typeof l.handle === "string" ? l.handle.trim() : "";
    const href = typeof l.href === "string" ? l.href.trim() : "";
    const icon: LinkIcon = VALID_LINK_ICONS.includes(l.icon as LinkIcon)
      ? (l.icon as LinkIcon)
      : "github";
    if (!label) throw new Error(`Link #${idx + 1} requires a label.`);
    if (!href || !isSafeUrl(href, true)) {
      throw new Error(`Link "${label}" has an invalid URL.`);
    }
    return { label, handle, href, icon };
  });

  return { site, projects, tools, links };
}

export async function readSiteContent(): Promise<{
  content: SiteContent;
  storage: "github" | "local";
}> {
  const { token, owner, repo, branch } = getGitHubConfig();

  if (token) {
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${CONTENT_REPO_PATH}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`GitHub read failed (${res.status}): ${errBody.slice(0, 200)}`);
    }

    const data = (await res.json()) as { content: string; encoding: string };
    const decoded = Buffer.from(data.content, "base64").toString("utf8");
    const parsed = JSON.parse(decoded) as SiteContent;
    return { content: parsed, storage: "github" };
  }

  const raw = await fs.readFile(LOCAL_CONTENT_PATH, "utf8");
  return { content: JSON.parse(raw) as SiteContent, storage: "local" };
}

export async function saveSiteContent(
  content: SiteContent,
  commitMessage = "Update site content via admin panel"
): Promise<{ storage: "github" | "local"; commitUrl?: string }> {
  const validated = validateSiteContent(content);
  const formattedJson = `${JSON.stringify(validated, null, 2)}\n`;
  const { token, owner, repo, branch } = getGitHubConfig();

  if (token) {
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${CONTENT_REPO_PATH}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    };

    // Fetch current SHA first
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      headers,
      cache: "no-store",
    });
    if (!getRes.ok) {
      const errBody = await getRes.text().catch(() => "");
      throw new Error(`GitHub SHA lookup failed (${getRes.status}): ${errBody.slice(0, 200)}`);
    }
    const existing = (await getRes.json()) as { sha: string };

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(formattedJson, "utf8").toString("base64"),
        sha: existing.sha,
        branch,
      }),
    });

    if (!putRes.ok) {
      const errBody = await putRes.text().catch(() => "");
      throw new Error(`GitHub commit failed (${putRes.status}): ${errBody.slice(0, 200)}`);
    }

    const result = (await putRes.json()) as { commit?: { html_url?: string } };
    return { storage: "github", commitUrl: result.commit?.html_url };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "GITHUB_TOKEN is not configured. Set GITHUB_TOKEN in your hosting environment variables to save changes in production."
    );
  }

  await fs.writeFile(LOCAL_CONTENT_PATH, formattedJson, "utf8");
  return { storage: "local" };
}

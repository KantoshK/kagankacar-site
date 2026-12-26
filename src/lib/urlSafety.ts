const PRIVATE_HOST_REGEX =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[::1\]|::1|172\.(1[6-9]|2\d|3[01])\.)/i;

const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

/**
 * Fail-closed URL validator for external links and tool URLs.
 * Rejects empty strings, control characters, and unsafe schemes (javascript:, data:, vbscript:, etc.).
 */
export function isSafeHttpUrl(
  raw: string | undefined | null,
  options?: { allowMailto?: boolean; requireHttps?: boolean }
): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || CONTROL_CHAR_REGEX.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return true;
    if (!options?.requireHttps && parsed.protocol === "http:") return true;
    if (options?.allowMailto && parsed.protocol === "mailto:") {
      // Basic mailto address sanity check (no newlines/control chars)
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.pathname);
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Strict validator for embedded iframe URLs:
 * - Must be https:
 * - Must NOT point to loopback / private network hosts
 * - Must NOT point to the site's own origin (prevents same-origin framing / sandbox bypass)
 */
export function isSafeEmbedUrl(
  raw: string | undefined | null,
  siteUrlOrOrigin?: string
): boolean {
  if (!isSafeHttpUrl(raw, { requireHttps: true })) return false;
  try {
    const parsed = new URL(raw!.trim());
    if (PRIVATE_HOST_REGEX.test(parsed.hostname)) return false;
    if (parsed.hostname.endsWith(".local") || parsed.hostname.endsWith(".internal")) {
      return false;
    }
    if (siteUrlOrOrigin) {
      try {
        const siteOrigin = new URL(siteUrlOrOrigin).origin;
        if (parsed.origin === siteOrigin) return false;
      } catch {
        // Ignore malformed siteUrlOrOrigin
      }
    }
    if (typeof window !== "undefined" && parsed.origin === window.location.origin) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates that a commit URL points strictly to https://github.com/.
 */
export function isSafeGitHubCommitUrl(raw: string | undefined | null): boolean {
  if (!isSafeHttpUrl(raw, { requireHttps: true })) return false;
  try {
    const parsed = new URL(raw!.trim());
    return parsed.origin === "https://github.com";
  } catch {
    return false;
  }
}

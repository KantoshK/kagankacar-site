"use client";

import type { Tool } from "@/data/items";
import { site } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";
import { isSafeEmbedUrl } from "@/lib/urlSafety";

export default function EmbeddedToolView({ tool }: { tool: Tool }) {
  const { locale, t } = useLanguage();
  const title = pickLocalized(tool.title, locale);
  const description = pickLocalized(tool.description, locale);
  const safeUrl = isSafeEmbedUrl(tool.url, site.url) ? tool.url!.trim() : null;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1>{title}</h1>
          <p className="text-sm text-muted">{description}</p>
        </div>
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-muted hover:text-fg"
          >
            {t.tools.embedOpenNewTab} ↗
          </a>
        )}
      </div>
      {safeUrl && (
        <div className="mt-8 overflow-hidden rounded-xl border border-line lg:-mx-20 xl:-mx-32">
          <iframe
            src={safeUrl}
            title={title}
            className="h-[75vh] min-h-[540px] w-full bg-bg"
            loading="lazy"
            referrerPolicy="no-referrer"
            allow="camera 'none'; microphone 'none'; geolocation 'none'"
            sandbox="allow-scripts allow-forms allow-downloads"
          />
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { tools } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";
import { isSafeHttpUrl } from "@/lib/urlSafety";

export default function ToolsContent() {
  const { locale, t } = useLanguage();
  const visibleTools = tools.filter((tool) => !tool.hidden);

  return (
    <>
      <h1>{t.tools.title}</h1>
      <p className="mt-4 text-muted">{t.tools.subtitle}</p>
      {visibleTools.length === 0 ? (
        <p className="mt-10 text-sm text-muted">{t.tools.empty}</p>
      ) : (
        <ul className="mt-10 border-t border-line">
          {visibleTools.map((tool) => {
            const title = pickLocalized(tool.title, locale);
            const description = pickLocalized(tool.description, locale);
            const isExternal = tool.kind === "external" && isSafeHttpUrl(tool.url);

            return (
              <li key={tool.slug} className="border-b border-line">
                {isExternal ? (
                  <a
                    href={tool.url!.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block py-5"
                  >
                    <h2 className="flex items-center gap-2 font-medium transition-colors group-hover:text-accent">
                      <span>{title}</span>
                      <span className="rounded border border-line px-1.5 py-0.5 text-[11px] font-normal text-muted">
                        {t.tools.openExternal} ↗
                      </span>
                    </h2>
                    <p className="mt-1 text-sm text-muted">{description}</p>
                  </a>
                ) : (
                  <Link href={`/tools/${tool.slug}`} className="group block py-5">
                    <h2 className="font-medium transition-colors group-hover:text-accent">{title}</h2>
                    <p className="mt-1 text-sm text-muted">{description}</p>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

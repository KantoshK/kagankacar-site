"use client";

import { projects } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";

export default function ProjectsContent() {
  const { locale, t } = useLanguage();

  return (
    <>
      <h1>{t.projects.title}</h1>
      {projects.length === 0 ? (
        <p className="mt-8 text-sm text-muted">{t.projects.empty}</p>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {projects.map((p, idx) => (
            <li
              key={p.id || `${p.title.en}-${idx}`}
              id={p.id || undefined}
              className="scroll-mt-20 flex flex-col rounded-lg border border-line p-5 transition-colors hover:border-muted"
            >
              <h2 className="font-medium">{pickLocalized(p.title, locale)}</h2>
              <p className="mt-2 flex-1 text-sm text-muted">{pickLocalized(p.description, locale)}</p>
              <ul aria-label={t.projects.techStackAria} className="mt-4 flex flex-wrap gap-1.5">
                {p.tags.map((tag) => (
                  <li key={tag} className="rounded border border-line px-2 py-0.5 text-xs text-muted">
                    {tag}
                  </li>
                ))}
              </ul>
              {(p.demo || p.repo) && (
                <div className="mt-5 flex gap-4 text-sm">
                  {p.demo && (
                    <a className="text-accent hover:underline" href={p.demo} target="_blank" rel="noreferrer">
                      {t.projects.liveDemo}
                    </a>
                  )}
                  {p.repo && (
                    <a className="text-accent hover:underline" href={p.repo} target="_blank" rel="noreferrer">
                      {t.projects.repository}
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

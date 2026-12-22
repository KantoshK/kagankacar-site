"use client";

import Link from "next/link";
import { site } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";

export default function HomeContent() {
  const { locale, t } = useLanguage();

  const sections = [
    ["/projects", t.home.sections.projectsTitle, t.home.sections.projectsDesc],
    ["/tools", t.home.sections.toolsTitle, t.home.sections.toolsDesc],
    ["/links", t.home.sections.linksTitle, t.home.sections.linksDesc],
  ];

  return (
    <>
      <h1>{site.name}</h1>
      <p className="mt-4 max-w-md text-lg text-muted">{pickLocalized(site.intro, locale)}</p>
      <p className="mt-8 text-sm">
        <span className="text-muted">{t.home.currentlyWorkingOn}</span> {pickLocalized(site.currently, locale)}
      </p>
      <ul className="mt-16 border-t border-line">
        {sections.map(([href, title, text]) => (
          <li key={href} className="border-b border-line">
            <Link href={href} className="group flex flex-wrap items-baseline justify-between gap-x-4 py-5">
              <span className="font-medium transition-colors group-hover:text-accent">{title}</span>
              <span className="text-sm text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

"use client";

import { links, type Link } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";

const icons: Record<Link["icon"], string> = {
  instagram: "M4 8h3l2-3h6l2 3h3v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  linkedin: "M3 8h18v12H3zM9 8V4h6v4M3 13h18",
  github: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  email: "M3 5h18v14H3zM3 6l9 7 9-7",
};

export default function LinksContent() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-sm">
      <h1>{t.links.title}</h1>
      <ul className="mt-10 space-y-3">
        {links.map((l) => (
          <li key={`${l.label}-${l.href}`}>
            <a
              href={l.href}
              {...(l.href.startsWith("http") && { target: "_blank", rel: "noreferrer me" })}
              className="group flex items-center gap-4 rounded-lg border border-line px-4 py-4 transition hover:-translate-y-0.5 hover:border-accent"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-5 fill-none stroke-current stroke-[1.5] group-hover:text-accent"
              >
                <path d={icons[l.icon]} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="font-medium">{l.label}</span>
              <span className="ml-auto truncate text-sm text-muted">{l.handle}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

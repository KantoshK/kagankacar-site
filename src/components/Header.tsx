"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { LOCALES } from "@/lib/i18n";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

export default function Header() {
  const path = usePathname();
  const { locale, setLocale, t } = useLanguage();

  const nav: [string, string][] = [
    ["/", t.nav.home],
    ["/projects", t.nav.projects],
    ["/tools", t.nav.tools],
    ["/links", t.nav.links],
  ];

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-5">
        <nav aria-label={t.nav.mainAria} className="flex gap-3.5 text-sm sm:gap-6">
          {nav.map(([href, label]) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`transition-colors hover:text-fg ${active ? "text-fg font-medium" : "text-muted"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t.nav.languageAria}
            className="flex items-center rounded-md border border-line p-0.5 text-xs"
          >
            {LOCALES.map((item) => {
              const isActive = locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLocale(item.code)}
                  title={item.name}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded px-1.5 py-1 font-medium transition-colors ${
                    isActive
                      ? "bg-fg text-bg"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t.nav.toggleDarkMode}
            className="grid size-8 cursor-pointer place-items-center rounded-md border border-line text-muted hover:text-fg"
          >
            <span aria-hidden className="dark:hidden">☾</span>
            <span aria-hidden className="hidden dark:inline">☀</span>
          </button>
        </div>
      </div>
    </header>
  );
}

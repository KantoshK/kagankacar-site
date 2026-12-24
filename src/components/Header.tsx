"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Check } from "lucide-react";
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
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!langOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [langOpen]);

  const nav: [string, string][] = [
    ["/", t.nav.home],
    ["/projects", t.nav.projects],
    ["/tools", t.nav.tools],
    ["/links", t.nav.links],
  ];

  const activeLocaleObj = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:px-5">
        <nav
          aria-label={t.nav.mainAria}
          className="flex min-w-0 items-center gap-3 text-[13px] sm:gap-6 sm:text-sm"
        >
          {nav.map(([href, label]) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap transition-colors hover:text-fg ${
                  active ? "font-medium text-fg" : "text-muted"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-label={t.nav.languageAria}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              className="flex h-8 w-[54px] cursor-pointer items-center justify-between rounded-md border border-line bg-bg px-2 text-xs font-medium text-muted transition-colors hover:border-muted hover:text-fg"
            >
              <span>{activeLocaleObj.label}</span>
              <ChevronDown
                className={`size-3.5 transition-transform duration-150 ${langOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>

            {langOpen && (
              <ul
                role="listbox"
                aria-label={t.nav.languageAria}
                className="absolute right-0 mt-1.5 w-32 overflow-hidden rounded-lg border border-line bg-bg py-1 shadow-md"
              >
                {LOCALES.map((item) => {
                  const isActive = locale === item.code;
                  return (
                    <li key={item.code} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onClick={() => {
                          setLocale(item.code);
                          setLangOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left text-xs transition-colors hover:bg-line/40 ${
                          isActive ? "font-medium text-fg" : "text-muted hover:text-fg"
                        }`}
                      >
                        <span>{item.name}</span>
                        {isActive && <Check className="size-3.5 text-accent" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t.nav.toggleDarkMode}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-line text-muted transition-colors hover:border-muted hover:text-fg"
          >
            <span aria-hidden className="dark:hidden">☾</span>
            <span aria-hidden className="hidden dark:inline">☀</span>
          </button>
        </div>
      </div>
    </header>
  );
}

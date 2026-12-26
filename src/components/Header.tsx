"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Check } from "lucide-react";
import { projects, tools } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { LOCALES, pickLocalized } from "@/lib/i18n";
import { isSafeHttpUrl } from "@/lib/urlSafety";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

type NavMenuKey = "projects" | "tools";

export default function Header() {
  const path = usePathname();
  const { locale, setLocale, t } = useLanguage();
  const [langOpen, setLangOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<NavMenuKey | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openNavMenu = (key: NavMenuKey) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenMenu(key);
  };

  const scheduleCloseNavMenu = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
    }, 120);
  };

  useEffect(() => {
    setOpenMenu(null);
  }, [path]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!langOpen && !openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangOpen(false);
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [langOpen, openMenu]);

  const topProjects = projects.slice(0, 3);
  const topTools = tools.filter((item) => !item.hidden).slice(0, 3);

  const nav: { href: string; label: string; menuKey?: NavMenuKey }[] = [
    { href: "/", label: t.nav.home },
    { href: "/projects", label: t.nav.projects, menuKey: "projects" },
    { href: "/tools", label: t.nav.tools, menuKey: "tools" },
    { href: "/links", label: t.nav.links },
  ];

  const activeLocaleObj = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:px-5">
        <nav
          aria-label={t.nav.mainAria}
          className="flex min-w-0 items-center gap-3 text-[13px] sm:gap-6 sm:text-sm"
        >
          {nav.map(({ href, label, menuKey }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);

            if (!menuKey) {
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
            }

            const isMenuOpen = openMenu === menuKey;

            return (
              <div
                key={href}
                className="relative"
                onMouseEnter={() => openNavMenu(menuKey)}
                onMouseLeave={scheduleCloseNavMenu}
                onFocus={() => openNavMenu(menuKey)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setOpenMenu(null);
                  }
                }}
              >
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  onClick={() => setOpenMenu(null)}
                  className={`inline-flex items-center whitespace-nowrap transition-colors hover:text-fg ${
                    active ? "font-medium text-fg" : "text-muted"
                  }`}
                >
                  {label}
                </Link>

                {isMenuOpen && (
                  <div
                    role="menu"
                    aria-label={label}
                    className="hidden sm:block absolute left-0 top-full z-40 pt-2"
                  >
                    <div className="w-52 overflow-hidden rounded-lg border border-line bg-bg py-1 shadow-md">
                      {menuKey === "tools" ? (
                        topTools.length > 0 ? (
                          topTools.map((tool) => {
                            const title = pickLocalized(tool.title, locale);
                            const isExternal = tool.kind === "external" && isSafeHttpUrl(tool.url);
                            const toolHref = isExternal ? tool.url!.trim() : `/tools/${tool.slug}`;
                            const isCurrent = !isExternal && path === toolHref;

                            return isExternal ? (
                              <a
                                key={tool.slug}
                                role="menuitem"
                                href={toolHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setOpenMenu(null)}
                                className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-xs text-muted transition-colors hover:bg-line/40 hover:text-fg"
                              >
                                <span className="truncate">{title}</span>
                                <span aria-hidden className="shrink-0 text-[10px]">↗</span>
                              </a>
                            ) : (
                              <Link
                                key={tool.slug}
                                role="menuitem"
                                href={toolHref}
                                onClick={() => setOpenMenu(null)}
                                className={`block w-full truncate px-3 py-1.5 text-xs transition-colors hover:bg-line/40 ${
                                  isCurrent
                                    ? "font-medium text-fg"
                                    : "text-muted hover:text-fg"
                                }`}
                              >
                                {title}
                              </Link>
                            );
                          })
                        ) : null
                      ) : topProjects.length > 0 ? (
                        topProjects.map((project, idx) => {
                          const title = pickLocalized(project.title, locale);
                          const projectHref = project.id
                            ? `/projects#${project.id}`
                            : "/projects";
                          return (
                            <Link
                              key={project.id || `${project.title.en}-${idx}`}
                              role="menuitem"
                              href={projectHref}
                              onClick={() => setOpenMenu(null)}
                              className="block w-full truncate px-3 py-1.5 text-xs text-muted transition-colors hover:bg-line/40 hover:text-fg"
                            >
                              {title}
                            </Link>
                          );
                        })
                      ) : null}

                      <div className="mt-1 border-t border-line pt-1">
                        <Link
                          role="menuitem"
                          href={href}
                          onClick={() => setOpenMenu(null)}
                          className="block w-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-line/40 hover:text-fg"
                        >
                          {t.nav.more}
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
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

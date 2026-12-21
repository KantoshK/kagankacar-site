"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [["/", "Home"], ["/projects", "Projects"], ["/tools", "Tools"], ["/links", "Links"]];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
}

export default function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
        <nav aria-label="Main" className="flex gap-4 text-sm sm:gap-6">
          {nav.map(([href, label]) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`transition-colors hover:text-fg ${active ? "text-fg" : "text-muted"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={toggleTheme} aria-label="Toggle dark mode"
          className="grid size-8 place-items-center rounded-md border border-line text-muted hover:text-fg">
          <span aria-hidden className="dark:hidden">☾</span>
          <span aria-hidden className="hidden dark:inline">☀</span>
        </button>
      </div>
    </header>
  );
}

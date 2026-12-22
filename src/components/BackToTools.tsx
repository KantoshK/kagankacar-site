"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";

export default function BackToTools() {
  const pathname = usePathname();
  const { t } = useLanguage();

  if (pathname === "/tools") return null;

  return (
    <div className="mb-4">
      <Link
        href="/tools"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
      >
        <span aria-hidden>←</span>
        <span>{t.tools.backToTools}</span>
      </Link>
    </div>
  );
}

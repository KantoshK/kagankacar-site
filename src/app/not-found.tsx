"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function NotFound() {
  const router = useRouter();
  const { t } = useLanguage();
  const nf = t.notFound;

  return (
    <div className="flex flex-col items-start py-6 sm:py-10">
      <p className="font-mono text-xs font-medium uppercase tracking-widest text-muted">404</p>
      <h1 className="mt-2">{nf.title}</h1>
      <p className="mt-3 max-w-md text-sm text-muted">{nf.description}</p>

      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex h-9 min-w-[108px] cursor-pointer items-center justify-center gap-1.5 rounded-md bg-fg px-3.5 text-sm font-medium text-bg transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="size-3.5 shrink-0" />
          <span>{nf.goBack}</span>
        </button>

        <Link
          href="/tools"
          className="inline-flex h-9 min-w-[108px] items-center justify-center rounded-md border border-line bg-bg px-3.5 text-sm font-medium text-fg transition-colors hover:border-muted"
        >
          {nf.backToTools}
        </Link>

        <Link
          href="/"
          className="inline-flex h-9 min-w-[108px] items-center justify-center rounded-md border border-line bg-bg px-3.5 text-sm font-medium text-muted transition-colors hover:border-muted hover:text-fg"
        >
          {nf.backToHome}
        </Link>
      </div>
    </div>
  );
}

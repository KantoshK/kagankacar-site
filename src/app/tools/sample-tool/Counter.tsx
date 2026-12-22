"use client";
import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

export default function Counter() {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const stats: [string, number][] = [
    [t.counter.words, words],
    [t.counter.characters, [...text].length],
    [t.counter.minutesToRead, Math.ceil(words / 200)],
  ];

  return (
    <>
      <h1>{t.counter.title}</h1>
      <div className="mt-10">
        <label htmlFor="text" className="text-sm text-muted">
          {t.counter.label}
        </label>
        <textarea
          id="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          placeholder={t.counter.placeholder}
          className="mt-2 w-full rounded-lg border border-line bg-transparent p-4 transition-colors focus:border-accent"
        />
        <dl className="mt-4 grid grid-cols-3 gap-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => setText("")}
          disabled={!text}
          className="mt-6 cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm hover:border-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t.counter.clear}
        </button>
      </div>
    </>
  );
}

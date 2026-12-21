"use client";
import { useState } from "react";

export default function Counter() {
  const [text, setText] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const stats = [["Words", words], ["Characters", [...text].length], ["Minutes to read", Math.ceil(words / 200)]];
  return (
    <div className="mt-10">
      <label htmlFor="text" className="text-sm text-muted">Your text (it stays in your browser)</label>
      <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} rows={9}
        placeholder="Type or paste here"
        className="mt-2 w-full rounded-lg border border-line bg-transparent p-4 transition-colors focus:border-accent" />
      <dl className="mt-4 grid grid-cols-3 gap-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={() => setText("")} disabled={!text}
        className="mt-6 rounded-md border border-line px-3 py-1.5 text-sm hover:border-muted disabled:opacity-40">
        Clear text
      </button>
    </div>
  );
}

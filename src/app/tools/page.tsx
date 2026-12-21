import Link from "next/link";
import { tools } from "@/data/items";

export const metadata = { title: "Tools", description: "Small interactive web tools and experiments.", alternates: { canonical: "/tools" } };

export default function Tools() {
  return (
    <>
      <h1>Tools</h1>
      <p className="mt-4 text-muted">A playground for small experiments.</p>
      <ul className="mt-10 border-t border-line">
        {tools.map((t) => (
          <li key={t.slug} className="border-b border-line">
            <Link href={`/tools/${t.slug}`} className="group block py-5">
              <h2 className="font-medium transition-colors group-hover:text-accent">{t.title}</h2>
              <p className="mt-1 text-sm text-muted">{t.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

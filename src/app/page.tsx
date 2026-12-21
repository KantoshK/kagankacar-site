import Link from "next/link";
import { site } from "@/data/items";

export const metadata = { alternates: { canonical: "/" } };

const sections = [
  ["/projects", "Projects", "Things I have made"],
  ["/tools", "Tools", "Small experiments you can use"],
  ["/links", "Links", "Where to find me"],
];

export default function Home() {
  return (
    <>
      <h1>{site.name}</h1>
      <p className="mt-4 max-w-md text-lg text-muted">{site.intro}</p>
      <p className="mt-8 text-sm"><span className="text-muted">Currently working on:</span> {site.currently}</p>
      <ul className="mt-16 border-t border-line">
        {sections.map(([href, title, text]) => (
          <li key={href} className="border-b border-line">
            <Link href={href} className="group flex flex-wrap items-baseline justify-between gap-x-4 py-5">
              <span className="font-medium transition-colors group-hover:text-accent">{title}</span>
              <span className="text-sm text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

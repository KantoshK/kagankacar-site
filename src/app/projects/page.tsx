import { projects } from "@/data/items";

export const metadata = { title: "Projects", description: "Portfolio projects by Kagan Kacar.", alternates: { canonical: "/projects" } };

export default function Projects() {
  return (
    <>
      <h1>Projects</h1>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {projects.map((p) => (
          <li key={p.title} className="flex flex-col rounded-lg border border-line p-5 transition-colors hover:border-muted">
            <h2 className="font-medium">{p.title}</h2>
            <p className="mt-2 flex-1 text-sm text-muted">{p.description}</p>
            <ul aria-label="Tech stack" className="mt-4 flex flex-wrap gap-1.5">
              {p.tags.map((t) => <li key={t} className="rounded border border-line px-2 py-0.5 text-xs text-muted">{t}</li>)}
            </ul>
            <div className="mt-5 flex gap-4 text-sm">
              {p.demo && <a className="text-accent hover:underline" href={p.demo} target="_blank" rel="noreferrer">Live demo</a>}
              {p.repo && <a className="text-accent hover:underline" href={p.repo} target="_blank" rel="noreferrer">Repository</a>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

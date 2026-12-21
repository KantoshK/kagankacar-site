export const site = {
  name: "Kagan Kacar",
  url: "https://example.com", // your real domain
  description: "Kagan Kacar's projects, small web tools and contact links.",
  intro: "I build small, focused things for the web.",
  currently: "Building this website.",
};

export type Project = { title: string; description: string; tags: string[]; demo?: string; repo?: string };
export type Tool = { slug: string; title: string; description: string };
export type Link = { label: string; handle: string; href: string; icon: "instagram" | "linkedin" | "github" | "email" };

// Placeholders: replace with your own.
export const projects: Project[] = [
  { title: "Personal website", description: "This site: four pages, light and dark themes.", tags: ["Next.js", "TypeScript", "Tailwind"], repo: "https://github.com/your-username/website" },
  { title: "Sample project", description: "Say what it does and who it is for.", tags: ["React"], demo: "https://example.com", repo: "https://github.com/your-username/sample" },
];

export const tools: Tool[] = [
  { slug: "sample-tool", title: "Text counter", description: "Count words, characters and reading time." },
  {
    slug: "pdf-tools",
    title: "PDF Tools",
    description: "Merge, split, compress, rotate PDFs, and convert images to PDF locally in your browser. Nice",
  },
];

export const links: Link[] = [
  { label: "Instagram", handle: "@kagankcr73", href: "https://instagram.com/kagankcr73", icon: "instagram" },
  { label: "LinkedIn", handle: "in/kagankacar", href: "https://linkedin.com/in/kagankacar", icon: "linkedin" },
  { label: "GitHub", handle: "KantoshK", href: "https://github.com/KantoshK", icon: "github" },
  { label: "Email", handle: "you@example.com", href: "mailto:you@example.com", icon: "email" },
];

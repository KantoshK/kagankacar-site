import rawContent from "./content.json";
import type { LocalizedText } from "@/lib/i18n";

export type SiteConfig = {
  name: string;
  url: string;
  description: LocalizedText;
  intro: LocalizedText;
  currently: LocalizedText;
};

export type Project = {
  id?: string;
  title: LocalizedText;
  description: LocalizedText;
  tags: string[];
  demo?: string;
  repo?: string;
};

export type ToolKind = "builtin" | "external" | "embed";

export type Tool = {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  kind?: ToolKind;
  url?: string;
  hidden?: boolean;
};

export type LinkIcon = "instagram" | "linkedin" | "github" | "email";

export type Link = {
  label: string;
  handle: string;
  href: string;
  icon: LinkIcon;
};

export type SiteContent = {
  site: SiteConfig;
  projects: Project[];
  tools: Tool[];
  links: Link[];
};

const content = rawContent as SiteContent;

export const site: SiteConfig = content.site;
export const projects: Project[] = content.projects;
export const tools: Tool[] = content.tools;
export const links: Link[] = content.links;
export const defaultContent: SiteContent = content;

import type { Metadata } from "next";
import Header from "@/components/Header";
import { LanguageProvider } from "@/components/LanguageProvider";
import SiteAnalytics from "@/components/SiteAnalytics";
import SiteAssistant from "@/components/SiteAssistant";
import { site } from "@/data/items";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description.en,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.name,
    description: site.description.en,
  },
  twitter: { card: "summary" },
};

const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <LanguageProvider>
          <Header />
          <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-14 sm:pt-8 sm:pb-16">{children}</main>
          <footer className="mx-auto w-full max-w-3xl border-t border-line px-5 py-6 text-sm text-muted">
            © {new Date().getFullYear()} {site.name}
          </footer>
          <SiteAssistant />
        </LanguageProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}

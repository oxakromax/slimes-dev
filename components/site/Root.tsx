import type { Metadata, Viewport } from "next";
import { getDictionary } from "@/content";
import { SITE_URL, htmlLang, localePath, ogLocale, type Locale } from "@/lib/i18n";

export function buildMetadata(lang: Locale): Metadata {
  const t = getDictionary(lang);
  const url = `${SITE_URL}${localePath(lang)}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: t.meta.title,
    description: t.meta.description,
    authors: [{ name: "Nicolás Hidalgo Soto", url: SITE_URL }],
    alternates: {
      canonical: url,
      languages: {
        en: `${SITE_URL}/`,
        es: `${SITE_URL}/es`,
        "pt-BR": `${SITE_URL}/pt`,
        "x-default": `${SITE_URL}/`,
      },
    },
    openGraph: {
      type: "profile",
      url,
      siteName: "slimes.dev",
      title: t.meta.title,
      description: t.meta.description,
      locale: ogLocale[lang],
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: t.meta.title }],
    },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description, images: ["/og.jpg"] },
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }], apple: "/apple-touch-icon.png" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1520" },
  ],
};

// Runs before paint: pick the theme (saved choice, else OS preference) and mark JS as available.
const themeScript = `(function(){try{var d=document.documentElement;d.classList.remove('no-js');var s=localStorage.getItem('theme');var t=s==='dark'||s==='light'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');d.dataset.theme=t;}catch(e){}})();`;

export function RootHtml({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return (
    <html lang={htmlLang[lang]} className="no-js" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

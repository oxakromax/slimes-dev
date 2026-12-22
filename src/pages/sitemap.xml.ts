import type { APIRoute } from "astro";
import { htmlLang, locales } from "@/lib/i18n";
import { modified, pageUrl } from "@/lib/seo";

const versions = [...locales.map((l) => [htmlLang[l], pageUrl(l)]), ["x-default", pageUrl("en")]].map(([l, u]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join("\n");

export const GET: APIRoute = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${locales.map((l) => `  <url>\n    <loc>${pageUrl(l)}</loc>\n${modified ? `    <lastmod>${modified}</lastmod>\n` : ""}${versions}\n  </url>`).join("\n")}
</urlset>
`);

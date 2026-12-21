import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RootHtml, buildMetadata } from "@/components/site/Root";
import { isLocale, locales } from "@/lib/i18n";
import "../../globals.css";

export { viewport } from "@/components/site/Root";
export const dynamicParams = false;

// English lives at "/" (app/(en)); this tree only serves the other locales.
export function generateStaticParams() {
  return locales.filter((l) => l !== "en").map((lang) => ({ lang }));
}

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) && lang !== "en" ? buildMetadata(lang) : {};
}

export default async function LocaleRootLayout({ children, params }: Readonly<{ children: React.ReactNode } & Props>) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === "en") notFound();
  return <RootHtml lang={lang}>{children}</RootHtml>;
}

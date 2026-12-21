import { notFound } from "next/navigation";
import { LandingPage } from "@/components/site/LandingPage";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-static";

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === "en") notFound();
  return <LandingPage lang={lang} />;
}

import { Contact, Footer } from "@/components/Contact";
import { Experience } from "@/components/Experience";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Principles } from "@/components/Principles";
import { ProjectGrid } from "@/components/Projects";
import { RevealObserver } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { Services } from "@/components/Services";
import { getDictionary } from "@/content";
import { links } from "@/content/projects";
import { SITE_URL, type Locale } from "@/lib/i18n";

export function LandingPage({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Nicolás Hidalgo Soto",
    alternateName: "slimes-dev",
    url: SITE_URL,
    image: `${SITE_URL}/img/nicolas.webp`,
    jobTitle: lang === "en" ? "Software Architect" : lang === "es" ? "Arquitecto de software" : "Arquiteto de software",
    email: `mailto:${links.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Santiago", addressCountry: "CL" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Universidad Finis Terrae" },
    sameAs: [links.github, links.linkedin],
    knowsAbout: ["Software architecture", "Next.js", "React", "GraphQL", "PostgreSQL", "Rust", "Go", "Model Context Protocol", "RPA"],
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-on-brand"
      >
        {t.ui.skip}
      </a>
      <Header locale={lang} t={t} />
      <main id="main">
        <Hero t={t} />
        <Services t={t} />
        <Section id="projects" index={t.projects.index} label={t.nav.projects} title={t.projects.title} lead={t.projects.lead} className="bg-surface/40">
          <ProjectGrid t={t} />
        </Section>
        <Principles t={t} />
        <Experience t={t} />
        <Contact t={t} />
      </main>
      <Footer t={t} />
      <RevealObserver />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

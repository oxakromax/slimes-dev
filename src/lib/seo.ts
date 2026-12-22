import { execFileSync } from "node:child_process";
import { getDictionary } from "@/copy";
import { links, projects } from "@/copy/projects";
import { SITE_URL, htmlLang, localePath, type Locale } from "./i18n";

export const NAME = "Nicolás Hidalgo Soto";
export const pageUrl = (l: Locale) => `${SITE_URL}${localePath(l)}`;

/** When the words of the page last changed, from git. Without a repository there is no date, instead of a false one. */
export const modified = (() => {
  try { return execFileSync("git", ["log", "-1", "--format=%cI", "--", "src/copy"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || undefined; } catch { return undefined; }
})();

const JOB: Record<Locale, string> = { en: "Independent software architect", es: "Arquitecto de software independiente", pt: "Arquiteto de software independente" };
const LANGUAGES = ["Rust", "Go", "Python", "Kotlin"];

/** Structured data. It only repeats what the page says in words. */
export function graph(lang: Locale) {
  const t = getDictionary(lang), url = pageUrl(lang), site = { "@id": `${SITE_URL}/#website` }, person = { "@id": `${SITE_URL}/#person` };
  const founded = t.experience.timeline.filter((e) => e.href);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", ...site, url: `${SITE_URL}/`, name: "slimes.dev", alternateName: NAME, inLanguage: Object.values(htmlLang), publisher: person },
      { "@type": "ProfilePage", "@id": `${url}#page`, url, name: t.meta.title, description: t.meta.description, inLanguage: htmlLang[lang], dateModified: modified, isPartOf: site, mainEntity: person },
      {
        "@type": "Person", ...person, name: NAME, alternateName: ["Nicolás Hidalgo", links.linkedinHandle, links.githubHandle], url: `${SITE_URL}/`,
        image: `${SITE_URL}/img/nicolas.webp`, jobTitle: JOB[lang], description: t.hero.lead, email: `mailto:${links.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Santiago", addressCountry: "CL" },
        alumniOf: { "@type": "CollegeOrUniversity", name: "Universidad Finis Terrae" },
        worksFor: founded.map((e) => ({ "@type": "Organization", name: e.org, url: e.href })),
        knowsAbout: [...t.services.items.map((s) => s.title), ...t.experience.stack.flatMap((s) => s.items.split(/, (?![^(]*\))/))],
        sameAs: [links.github, links.linkedin],
      },
      ...t.services.items.map((s, i) => ({
        "@type": "Service", "@id": `${url}#service-${i + 1}`, name: s.title, serviceType: s.title, description: `${s.summary} ${s.items.join(". ")}.`, provider: person,
        areaServed: ["Chile", "Brazil", "United States"].map((name) => ({ "@type": "Country", name })),
      })),
      ...projects.map((p) => {
        const about = { "@id": `${url}#${p.id}`, name: p.name, description: t.projects.copy[p.id].hook, keywords: p.tags.join(", "), author: person };
        return p.repo ? { "@type": "SoftwareSourceCode", ...about, codeRepository: p.repo, url: p.live ?? p.repo, programmingLanguage: p.tags.filter((x) => LANGUAGES.includes(x)) } : { "@type": "WebSite", ...about, url: p.live };
      }),
    ],
  };
}

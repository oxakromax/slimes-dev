import type { APIRoute } from "astro";
import { getDictionary } from "@/copy";
import { links, projects } from "@/copy/projects";
import { NAME, pageUrl } from "@/lib/seo";

/** The whole page as plain Markdown, for assistants that would rather not read HTML (https://llmstxt.org). Same words, same source. */
export const GET: APIRoute = () => {
  const t = getDictionary("en"), list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  return new Response(`# ${NAME}

> ${t.meta.description}

${t.hero.lead}

${list([...t.hero.proof, t.contact.overlap, `Email: ${links.email}`])}

## Pages

- [English](${pageUrl("en")})
- [Español](${pageUrl("es")})
- [Português](${pageUrl("pt")})

## Services

${t.services.lead}

${t.services.items.map((s) => `### ${s.title}\n\n${s.summary}\n\n${list(s.items)}\n\nWays to work together: ${s.engagement}`).join("\n\n")}

## Projects

${projects.map((p) => { const c = t.projects.copy[p.id]; return `- [${p.name}](${p.live ?? p.repo}): ${c.hook} ${c.why} ${c.detail}${p.live && p.repo ? ` Source: ${p.repo}` : ""}`; }).join("\n")}

## How I work

${list(t.principles.items.map((p) => `${p.title}: ${p.body}`))}

## Experience

${list(t.experience.timeline.map((e) => `${e.period}: ${e.role}, ${e.org}. ${e.body}`))}
- Education: ${t.experience.education}

## Stack

${list(t.experience.stack.map((s) => `${s.group}: ${s.items}`))}

## Contact

- [LinkedIn](${links.linkedin})
- [GitHub](${links.github})
`);
};

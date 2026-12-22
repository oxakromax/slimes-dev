import type { Locale } from "@/lib/i18n";

/** Everything written on the objects themselves. The lettering of the plan is English in every language, like the names of the services. */
export interface Words {
  phone: { now: string; ask: [string, string]; what: string; time: string; for: string; reason: string; via: string; hold: string; deny: string; approved: string; expires: string; done: string };
  stamp: [string, string];
  brightness: string;
  /** States of a robot on the monitor. */
  bots: { running: string; queued: string; attention: string; done: string };
  solder: { name: string; core: string; warning: string };
  revisions: [year: string, org: string][];
  next: [string, string];
  memory: string;
}

export const WORDS: Record<Locale, Words> = {
  en: {
    phone: { now: "now", ask: ["An agent", "needs approval"], what: "Root access", time: "30 minutes", for: "For:", reason: "a system update", via: "On this PC, with ", hold: "Hold to approve", deny: "Deny", approved: "Approved", expires: "Expires in 30 min", done: "Done" },
    stamp: ["APPROVED", "REVIEWED BY A PERSON"],
    brightness: "BRIGHT",
    bots: { running: "Running", queued: "Queued", attention: "Attention", done: "Done" },
    solder: { name: "SOLDER", core: "ROSIN CORE 2.2%", warning: "contains lead" },
    revisions: [["2015", "INDEPENDENT"], ["2021", "MIRAGROUP"], ["2024", "SISUA DIGITAL"], ["NOV 2026", "TEPUYEN"], ["DEC 2026", "TREVASKA"]],
    next: ["YOUR PROJECT", "REV 00 · BLANK SHEET"],
    memory: "1.1 GB",
  },
  es: {
    phone: { now: "ahora", ask: ["Un agente", "pide permiso"], what: "Acceso root", time: "30 minutos", for: "Para:", reason: "actualizar el sistema", via: "En este PC, con ", hold: "Mantén el dedo para aprobar", deny: "Rechazar", approved: "Aprobado", expires: "Vence en 30 min", done: "Listo" },
    stamp: ["APROBADO", "REVISADO POR UNA PERSONA"],
    brightness: "BRILLO",
    bots: { running: "En curso", queued: "En cola", attention: "Atención", done: "Listo" },
    solder: { name: "SOLDADURA", core: "NÚCLEO DE RESINA 2,2 %", warning: "contiene plomo" },
    revisions: [["2015", "INDEPENDIENTE"], ["2021", "MIRAGROUP"], ["2024", "SISUA DIGITAL"], ["NOV 2026", "TEPUYEN"], ["DIC 2026", "TREVASKA"]],
    next: ["TU PROYECTO", "REV 00 · HOJA EN BLANCO"],
    memory: "1,1 GB",
  },
  pt: {
    phone: { now: "agora", ask: ["Um agente", "pede permissão"], what: "Acesso root", time: "30 minutos", for: "Para:", reason: "atualizar o sistema", via: "Neste PC, com ", hold: "Segure para aprovar", deny: "Recusar", approved: "Aprovado", expires: "Expira em 30 min", done: "Pronto" },
    stamp: ["APROVADO", "REVISADO POR UMA PESSOA"],
    brightness: "BRILHO",
    bots: { running: "Em curso", queued: "Na fila", attention: "Atenção", done: "Pronto" },
    solder: { name: "SOLDA", core: "NÚCLEO DE RESINA 2,2%", warning: "contém chumbo" },
    revisions: [["2015", "INDEPENDENTE"], ["2021", "MIRAGROUP"], ["2024", "SISUA DIGITAL"], ["NOV 2026", "TEPUYEN"], ["DEZ 2026", "TREVASKA"]],
    next: ["SEU PROJETO", "REV 00 · FOLHA EM BRANCO"],
    memory: "1,1 GB",
  },
};

import type { Locale } from "@/lib/i18n";

/** Everything written on the objects themselves. The lettering of the plan is English in every language, like the names of the services. */
export interface Words {
  phone: { now: string; ask: [string, string]; what: string; time: string; for: string; reason: string; via: string; hold: string; deny: string; approved: string; expires: string; done: string };
  stamp: [string, string];
  brightness: string;
  /** The letter: four lines, the one that is highlighted, the one whose "10:00" gets corrected by hand, the goodbye and who signs. At most 44 characters each. */
  letter: [string, string, string, string, string, string, string, string];
  /** The city is invented and Chilean: common words are translated, proper names of streets and districts are not. */
  map: {
    legend: string; rows: [string, string, string, string, string, string]; scale: string; height: string;
    index: string; kinds: { streets: string; districts: string; places: string }; cover: [string, string, string]; ticket: [string, string, string];
    river: string; route: string; ring: string; centre: string; south: string; hill: string; park: string; stadium: string; range: string;
  };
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
    letter: ["We noticed your team runs deliveries for", "three cities on spreadsheets, and every", "change is announced by phone. We can bring", "all of that together in one place.", "That is about six hours less every week.", "Would Thursday at 10:00 suit you for a call?", "Kind regards,", "Sales team"],
    map: {
      legend: "LEGEND", rows: ["Motorway", "Avenue", "Metro", "Railway", "Park", "Contour line"], scale: "1:20,000", height: "1,240",
      index: "STREET INDEX", kinds: { streets: "STREETS", districts: "DISTRICTS", places: "PLACES" }, cover: ["CITY", "STREET MAP", "STREETS · METRO · PARKS"], ticket: ["TICKET", "TODAY 21:00", "ADMIT ONE · HALL 2"],
      river: "LAUCAY RIVER", route: "ROUTE 12", ring: "RING ROAD", centre: "CENTRE", south: "SOUTH SIDE", hill: "EL PEUMO HILL", park: "South Park", stadium: "Stadium", range: "THE ANDES",
    },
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
    letter: ["Vimos que su equipo coordina los despachos", "de tres ciudades con planillas, y que cada", "cambio se avisa por teléfono. Podemos dejar", "esa coordinación en un solo lugar.", "Son unas seis horas menos por semana.", "¿Le acomoda conversar el jueves a las 10:00?", "Saludos,", "Equipo comercial"],
    map: {
      legend: "LEYENDA", rows: ["Autopista", "Avenida", "Metro", "Ferrocarril", "Parque", "Curva de nivel"], scale: "1:20.000", height: "1.240",
      index: "ÍNDICE DE CALLES", kinds: { streets: "CALLES", districts: "BARRIOS", places: "LUGARES" }, cover: ["PLANO", "DE LA CIUDAD", "CALLES · METRO · PARQUES"], ticket: ["ENTRADA", "HOY 21:00", "ADMITE UNO · SALA 2"],
      river: "RÍO LAUCAY", route: "RUTA 12", ring: "CIRCUNVALACIÓN", centre: "CENTRO", south: "BARRIO SUR", hill: "CERRO EL PEUMO", park: "Parque Sur", stadium: "Estadio", range: "CORDILLERA",
    },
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
    letter: ["Vimos que sua equipe coordena as entregas", "de três cidades com planilhas, e que cada", "mudança é avisada por telefone. Podemos", "reunir essa coordenação em um só lugar.", "São umas seis horas a menos por semana.", "Podemos conversar na quinta às 10:00?", "Atenciosamente,", "Equipe comercial"],
    map: {
      legend: "LEGENDA", rows: ["Rodovia", "Avenida", "Metrô", "Ferrovia", "Parque", "Curva de nível"], scale: "1:20.000", height: "1.240",
      index: "ÍNDICE DE RUAS", kinds: { streets: "RUAS", districts: "BAIRROS", places: "LUGARES" }, cover: ["MAPA", "DA CIDADE", "RUAS · METRÔ · PARQUES"], ticket: ["INGRESSO", "HOJE 21:00", "VÁLIDO PARA UM · SALA 2"],
      river: "RIO LAUCAY", route: "ROTA 12", ring: "ANEL VIÁRIO", centre: "CENTRO", south: "ZONA SUL", hill: "MORRO EL PEUMO", park: "Parque Sul", stadium: "Estádio", range: "CORDILHEIRA",
    },
    memory: "1,1 GB",
  },
};

import type { Dictionary } from "./types";

export const es: Dictionary = {
  meta: {
    title: "Nicolás Hidalgo — Arquitecto de software independiente en Chile",
    description:
      "Arquitecto de software freelance e ingeniero full-stack senior en Santiago de Chile. Plataformas web, IA y MCP, automatización RPA. Disponible para consultoría.",
  },
  nav: {
    services: "Qué hago",
    projects: "Proyectos",
    principles: "Cómo trabajo",
    experience: "Trayectoria",
    contact: "Contacto",
  },
  ui: {
    skip: "Saltar al contenido",
    language: "Idioma",
    themeLight: "Cambiar a tema claro",
    themeDark: "Cambiar a tema oscuro",
    menu: "Abrir menú",
    close: "Cerrar menú",
    github: "GitHub",
    live: "En línea",
    whyItMatters: "Por qué importa",
    copy: "Copiar",
    copied: "Copiado",
    nav: "Principal",
    copyEmail: "Copiar dirección de correo",
    copyCommand: "Copiar comando de instalación",
    details: "Detalles técnicos",
    includes: "Qué incluye",
  },
  hero: {
    status: "Disponible para consultoría · Santiago, Chile (CLT)",
    tagline: "Arquitecto de software freelance · Ingeniero full-stack",
    title: "Arquitectura de software y sistemas que se mantienen firmes en producción.",
    lead: "Soy Nicolás Hidalgo, arquitecto de software independiente. Ayudo a equipos a diseñar plataformas web sólidas, darles a los agentes de IA acceso seguro a sistemas reales y construir las herramientas de bajo nivel que sostienen la operación.",
    ctaPrimary: "Conversemos",
    ctaSecondary: "Ver proyectos",
    proof: ["Desarrollando software desde 2015", "Líder técnico desde 2021", "Cofundador de 2 empresas de software"],
  },
  desk: {
    loading: "Preparando la mesa",
    enter: "Entrar sin esperar",
    start: "El plano",
    rail: "Capítulos",
    rooms: {
      label: "Servicios del plano",
      hint: "Haz clic en una habitación para apagar ese servicio.",
      other: "Sin {rooms}: las peticiones toman otra ruta.",
      none: "Sin {rooms}: no queda ninguna ruta.",
    },
    memory: {
      caption: "de memoria con 12 servidores MCP configurados",
      estimate: "Es una estimación, según el promedio por servidor.",
      eager: "Sin mcp-lazy",
      lazy: "Con mcp-lazy",
      tool: "Usar una herramienta",
    },
    bench: "El resto de la mesa",
    notes: {
      s1: "El edificio completo: cada habitación es un servicio y cada puerta, un límite.",
      s2: "Más cerca, en la puerta: esta petición pasa por AUTH antes de llegar a la API.",
      s3: "Hasta el último pin: también hago la parte que nadie ve.",
      p1: "Doce servidores en su bandeja. Solo queda encendido el que despierta a los demás.",
      p2: "El teléfono de la mesa recibe la solicitud. Sin tu huella, no se abre nada.",
      r1: "Apagamos API 1. Las peticiones siguen por otra ruta.",
      r2: "Hay una sola entrada, y está dibujada desde el primer plano.",
      r3: "Memoria medida: en blanco la alternativa, en naranja lo mío. Cada par usa su propia escala.",
      r4: "La maqueta se guarda. El plano se queda con ustedes.",
      e1: "El primer plano tenía una sola habitación.",
      e5: "Más de diez años después, el mismo plano con todas sus habitaciones.",
    },
  },
  services: {
    index: "01",
    lead: "Tres tipos de trabajo, muchas veces en el mismo proyecto. Puedo asesorar, liderar un equipo a tiempo parcial o desarrollarlo yo mismo.",
    items: [
      {
        title: "Arquitectura de plataformas",
        summary: "Plataformas web que sobreviven a su segundo año: límites claros, contratos tipados e infraestructura sin sorpresas.",
        items: [
          "Revisiones de arquitectura y documentación de decisiones (ADR)",
          "Base técnica en Next.js / React + GraphQL + PostgreSQL",
          "Autenticación (Entra ID, SSO), caché y colas de trabajo",
          "Modernización de sistemas legados sin reescribir todo de golpe",
        ],
        engagement: "Asesoría · líder técnico a tiempo parcial · desarrollo",
      },
      {
        title: "IA y herramientas MCP",
        summary: "Agentes LLM integrados con tus sistemas reales, con estructura, límites y aprobación humana.",
        items: [
          "Servidores MCP para herramientas y operaciones internas",
          "Flujos con agentes para equipos de ingeniería",
          "Aprobación humana y manejo de secretos para agentes",
          "Diseño de contexto eficiente en tokens y costos",
        ],
        engagement: "Prototipo · puesta en producción · capacitación",
      },
      {
        title: "Automatización y sistemas",
        summary: "El trabajo poco vistoso que ahorra horas todos los días, desde integraciones ERP hasta herramientas nativas.",
        items: [
          "RPA con UiPath y Power Automate",
          "Integración de ERP: SAP, Infor M3",
          "Monitoreo, sincronización en tiempo real y flujos de datos",
          "Herramientas nativas y para Linux en Rust",
        ],
        engagement: "Levantamiento · entrega · soporte a largo plazo",
      },
    ],
  },
  projects: {
    index: "02",
    lead: "Proyectos públicos y productos que diseñé y construí. Cada uno existe porque había un problema real que resolver.",
    copy: {
      countersign: {
        domain: "Seguridad · Go · Flutter",
        hook: "Aprueba desde el celular, con tu huella, cuando un agente te pide un secreto.",
        why: "Los agentes de IA reciben tokens y aprobaciones sin que los secretos pasen nunca por el chat, los logs ni archivos de configuración.",
        detail:
          "El PC y el celular se vinculan una vez con un QR y un código de 6 dígitos, sin cuentas. Las respuestas las firma una llave del Android Keystore protegida con huella; el relay en Cloudflare solo guarda texto cifrado. Protocolo documentado, modelo de amenazas y vectores de prueba compartidos entre Go, TypeScript y Dart.",
      },
      "mcp-lazy": {
        hook: "Inicia los servidores MCP solo cuando de verdad se llama a una herramienta.",
        why: "Con 12 servidores reales, una sesión de IA en reposo baja de cerca de 1,1 GB a unos 41 MB de memoria.",
        detail:
          "Responde el listado de herramientas desde caché, levanta cada servidor en su primera llamada real y lo detiene tras 30 minutos sin uso. Importa la configuración de Claude Code, Gemini CLI, opencode, Cursor, VS Code y Windsurf. Binarios firmados para seis plataformas.",
      },
      prospecta: {
        badge: "En producción · Tepuyen",
        hook: "Prospección B2B por correo asistida por IA, donde una persona aprueba cada mensaje.",
        why: "Los equipos comerciales escalan su prospección sin entregarle su reputación a un bot autónomo.",
        detail: "SaaS en producción de Tepuyen, el laboratorio de software que cofundé. API en Rust (axum, sqlx, PostgreSQL) y cliente en Flutter.",
      },
      swell: {
        domain: "Escritorio · Rust",
        badge: "v1.3 · 5 paquetes",
        hook: "Un cliente nativo y rápido de TIDAL con reproducción Hi-Res bit-perfect.",
        why: "Reproduce FLAC de 24 bits/192 kHz sin alterar usando 61 MB de memoria, frente a 131 MB del cliente de referencia en Linux.",
        detail:
          "Rust, GTK 4 y GStreamer, con diseño adaptable desde pantallas de celular hasta monitores anchos; la caché local muestra 1.295 favoritos 0,42 s después de abrir. Paquetes para Flatpak, deb, rpm, macOS y Windows; AUR en camino. No oficial, sin afiliación con TIDAL.",
      },
      "root-lease": {
        domain: "Seguridad · Linux",
        hook: "Sudo temporal que vive solo en RAM y expira automáticamente.",
        why: "Da acceso root a agentes y scripts por un tiempo acotado, sin dejar reglas permanentes de acceso sin contraseña en disco.",
        detail:
          "Se aprueba con un PIN (hash scrypt, bloqueo tras 3 intentos fallidos) o desde el celular vía Countersign, donde el propio root verifica la firma del teléfono. Vence con un timer de systemd y desaparece al reiniciar.",
      },
      eventus: {
        domain: "Plataforma · Go · Flutter",
        badge: "En desarrollo",
        hook: "Una plataforma centrada en el mapa para descubrir eventos en Chile.",
        why: "Muestra en un mapa lo que pasa cerca, en vez de disperso en redes sociales.",
        detail: "La fundé y dirijo la arquitectura: app en Flutter, backend en Go y PostgreSQL con PostGIS para consultas geoespaciales. En desarrollo; la landing ya está publicada.",
      },
      mousecraft: {
        domain: "Entrada · Rust",
        badge: "Inicial · v0.1",
        hook: "Remapeo de botones del mouse por aplicación, para Linux y Windows.",
        why: "Asigna cualquier botón a desplazamiento suave, atajos, macros o capas, con un perfil distinto por aplicación.",
        detail: "Un servicio liviano en Rust hace el remapeo y una app aparte en GPUI edita los perfiles. Versión inicial, probada en KDE Plasma 6.",
      },
      "uipath-monitor": {
        badge: "Tesis · 2023",
        hook: "Monitoreo de robots UiPath. Mi proyecto de título.",
        why: "Da a los equipos de operación RPA un solo lugar para ver el estado y las fallas de los robots en todos sus procesos.",
        detail: "Tres servicios: una API REST en Go (Echo, GORM, PostgreSQL), un monitor que consulta la API de Orchestrator de UiPath y un frontend en Flutter.",
      },
    },
    contrib: {
      before: "También contribuyo a otros proyectos, por ejemplo con ",
      link: "una corrección integrada en High Tide",
      after: " que saca las llamadas de Discord RPC del hilo principal de GTK.",
    },
  },
  principles: {
    index: "03",
    lead: "Cuatro reglas que me exijo, en proyectos de clientes y en los míos.",
    items: [
      {
        title: "Base estable, apuestas acotadas",
        body: "Tecnología probada para lo que no puede fallar. Lo nuevo, solo donde aporta una ventaja real y siempre con un plan para volver atrás.",
      },
      {
        title: "La seguridad es parte del diseño",
        body: "Modelo de amenazas antes que funcionalidades. Los secretos nunca pasan por chat, logs ni archivos de configuración; por eso existe Countersign.",
      },
      {
        title: "Primero medir, después afirmar",
        body: "Toda afirmación de rendimiento viene con números y método. Si no puedo medirlo, lo digo en vez de adivinar.",
      },
      {
        title: "Dejar al equipo más preparado",
        body: "Estándares, revisiones y documentación, para que el sistema y quienes lo operan sigan bien cuando termine mi participación.",
      },
    ],
    results: [
      { value: "1,1 GB → 41 MB", text: "de memoria con una sesión de IA en reposo y 12 servidores MCP", source: "mcp-lazy" },
      { value: "131 MB → 61 MB", text: "de memoria frente al cliente de referencia en Linux, con FLAC de 24 bits/192 kHz", source: "Swell" },
      { value: "0,42 s", text: "desde que se abre la app hasta mostrar 1.295 favoritos de la caché local", source: "Swell" },
    ],
  },
  experience: {
    index: "04",
    lead: "Cerca de cinco años en roles senior y de liderazgo técnico, y trabajo independiente desde 2015.",
    timeline: [
      {
        period: "Dic 2026 — hoy",
        role: "Cofundador, líder técnico",
        org: "Trevaska",
        href: "https://trevaska.com",
        body: "Consultora de automatización, software a medida, IA y arquitectura para empresas medianas en Chile.",
      },
      {
        period: "Nov 2026 — hoy",
        role: "Cofundador",
        org: "Tepuyen",
        href: "https://tepuyen.com",
        body: "Laboratorio de software en la nube. Construimos y operamos Prospecta, un SaaS de prospección con IA y aprobación humana.",
      },
      {
        period: "2024 — 2026",
        role: "Senior Solution Developer · Automation Developer",
        org: "Sisua Digital",
        body: "Construí el framework interno en Next.js 16 / React 19 / GraphQL que se usa como base de los proyectos empresariales, y servidores MCP que dan a los agentes acceso a orquestación RPA, tickets y gestión de proyectos. Lideré el equipo de automatización en integraciones con SAP e Infor M3. Hoy como consultor externo.",
      },
      {
        period: "2021 — 2023",
        role: "Master Developer · Consultor",
        org: "MIRAGroup",
        body: "Líder técnico en proyectos RPA empresariales: arquitectura, estándares, infraestructura de UiPath Cloud y mentoría.",
      },
      {
        period: "2015 — hoy",
        role: "Ingeniero y consultor independiente",
        org: "Independiente",
        body: "Software para empresas, startups y personas: integración de ERP, dashboards, sincronización en tiempo real, control de inventario y modernización de sistemas legados.",
      },
    ],
    photoAlt: "Retrato de Nicolás Hidalgo al aire libre en la cordillera nevada",
    photoCaption: "Nicolás Hidalgo · Santiago, CL",
    stackTitle: "Stack que uso en producción",
    stack: [
      { group: "Frontend", items: "React 19, Next.js, TypeScript, Tailwind, Flutter" },
      { group: "Backend", items: "Go, Rust, Node.js, Python, C# / .NET, Kotlin" },
      { group: "Datos y APIs", items: "PostgreSQL, Redis, GraphQL (Pothos, Apollo), Prisma, SQL Server" },
      { group: "Nube e infra", items: "Cloudflare Workers, Azure, AWS, GCP, Linux, systemd" },
      { group: "IA y automatización", items: "MCP, Anthropic API, Gemini, UiPath, SAP, Infor M3" },
    ],
    education: "Ingeniería Civil en Informática y Telecomunicaciones · Universidad Finis Terrae. Egreso en 2022, defensa de tesis en 2023.",
  },
  contact: {
    index: "05",
    title: "La próxima hoja está en blanco.",
    lead: "¿Necesitas diseñar, rescatar o escalar un sistema? Cuéntame del sistema, el equipo y tus restricciones. Te diré con franqueza si soy la persona indicada.",
    emailLabel: "Correo",
    overlap: "Desde Santiago de Chile, en horario de Chile. Es compatible con la costa este de EE. UU., Brasil y casi toda Latinoamérica.",
    links: { github: "Código abierto", linkedin: "Trayectoria" },
  },
  footer: {
    rights: "Nicolás Hidalgo Soto",
    built: "Hecho con Astro y Three.js sobre Cloudflare Workers.",
  },
};

import type { Dictionary } from "./types";

export const pt: Dictionary = {
  meta: {
    title: "Nicolás Hidalgo — Arquiteto de software independente no Chile",
    description:
      "Arquiteto de software freelancer e engenheiro full-stack sênior em Santiago, Chile. Plataformas web, IA e MCP, automação RPA. Disponível para consultoria.",
  },
  nav: {
    services: "O que eu faço",
    projects: "Projetos",
    principles: "Como eu trabalho",
    experience: "Trajetória",
    contact: "Contato",
  },
  ui: {
    skip: "Pular para o conteúdo",
    language: "Idioma",
    themeLight: "Mudar para tema claro",
    themeDark: "Mudar para tema escuro",
    menu: "Abrir menu",
    close: "Fechar menu",
    github: "GitHub",
    live: "No ar",
    whyItMatters: "Por que importa",
    copy: "Copiar",
    copied: "Copiado",
    nav: "Principal",
    copyEmail: "Copiar endereço de e-mail",
    copyCommand: "Copiar comando de instalação",
    details: "Detalhes técnicos",
    includes: "O que inclui",
  },
  hero: {
    status: "Disponível para consultoria · Santiago, Chile (CLT)",
    tagline: "Arquiteto de software freelancer · Engenheiro full-stack",
    title: "Arquitetura de software e sistemas que se mantêm firmes em produção.",
    lead: "Sou Nicolás Hidalgo, arquiteto de software independente. Ajudo times a projetar plataformas web sólidas, dar aos agentes de IA acesso seguro a sistemas reais e construir as ferramentas de baixo nível que sustentam a operação.",
    ctaPrimary: "Vamos conversar",
    ctaSecondary: "Ver projetos",
    proof: ["Desenvolvendo software desde 2015", "Tech lead desde 2021", "Cofundador de 2 empresas de software"],
  },
  desk: {
    loading: "Preparando a mesa",
    enter: "Entrar sem esperar",
    start: "A planta",
    rail: "Capítulos",
    rooms: {
      label: "Serviços da planta",
      hint: "Clique em um cômodo para desligar esse serviço.",
      other: "Sem {rooms}: as requisições seguem por outra rota.",
      none: "Sem {rooms}: não resta nenhuma rota.",
    },
    memory: {
      caption: "de memória com 12 servidores MCP configurados",
      estimate: "É uma estimativa, pela média por servidor.",
      eager: "Sem mcp-lazy",
      lazy: "Com mcp-lazy",
      tool: "Usar uma ferramenta",
    },
    bench: "O resto da mesa",
    notes: {
      s1: "O edifício inteiro: cada cômodo é um serviço e cada porta, uma fronteira.",
      s2: "Mais perto, na porta: esta requisição passa pelo AUTH antes de chegar à API.",
      s3: "Até o último pino: também faço a parte que ninguém vê.",
      p1: "Doze servidores na bandeja. Só fica ligado o que acorda os outros.",
      p2: "O celular da mesa recebe a solicitação. Sem a sua digital, nada se abre.",
      r1: "Desligamos a API 1. As requisições seguem por outra rota.",
      r2: "Há uma única entrada, e ela está desenhada desde a primeira planta.",
      r3: "Memória medida: em branco a alternativa, em laranja o meu. Cada par usa a própria escala.",
      r4: "A maquete é guardada. A planta fica com vocês.",
      e1: "A primeira planta tinha um só cômodo.",
      e5: "Mais de dez anos depois, a mesma planta com todos os cômodos.",
    },
  },
  services: {
    index: "01",
    lead: "Três tipos de trabalho, muitas vezes no mesmo projeto. Posso dar consultoria, liderar um time em tempo parcial ou desenvolver eu mesmo.",
    items: [
      {
        title: "Arquitetura de plataformas",
        summary: "Plataformas web que sobrevivem ao segundo ano: fronteiras claras, contratos tipados e infraestrutura sem surpresas.",
        items: [
          "Revisões de arquitetura e registros de decisão (ADRs)",
          "Base técnica em Next.js / React + GraphQL + PostgreSQL",
          "Autenticação (Entra ID, SSO), cache e filas de jobs",
          "Modernização de legado sem reescrever tudo de uma vez",
        ],
        engagement: "Consultoria · tech lead em tempo parcial · desenvolvimento",
      },
      {
        title: "IA e ferramentas MCP",
        summary: "Agentes LLM integrados aos seus sistemas reais, com estrutura, limites e aprovação humana.",
        items: [
          "Servidores MCP para ferramentas e operações internas",
          "Fluxos com agentes para times de engenharia",
          "Aprovação humana e gestão de segredos para agentes",
          "Desenho de contexto eficiente em tokens e custos",
        ],
        engagement: "Protótipo · produção · capacitação",
      },
      {
        title: "Automação e sistemas",
        summary: "O trabalho de bastidores que economiza horas todos os dias, de integrações com ERP a ferramentas nativas.",
        items: [
          "RPA com UiPath e Power Automate",
          "Integração de ERP: SAP, Infor M3",
          "Monitoramento, sincronização em tempo real e pipelines de dados",
          "Ferramentas nativas e para Linux em Rust",
        ],
        engagement: "Diagnóstico · entrega · suporte de longo prazo",
      },
    ],
  },
  projects: {
    index: "02",
    lead: "Projetos públicos e produtos que projetei e construí. Cada um existe porque havia um problema real para resolver.",
    copy: {
      countersign: {
        domain: "Segurança · Go · Flutter",
        hook: "Aprove no celular, com sua digital, quando um agente pede um segredo.",
        why: "Agentes de IA recebem tokens e aprovações sem que os segredos passem pelo chat, por logs ou por arquivos de configuração.",
        detail:
          "PC e celular se pareiam uma vez com um QR code e um código de 6 dígitos, sem contas. As respostas são assinadas por uma chave do Android Keystore protegida pela digital; o relay na Cloudflare só armazena texto cifrado. Protocolo documentado, modelo de ameaças e vetores de teste compartilhados entre Go, TypeScript e Dart.",
      },
      "mcp-lazy": {
        hook: "Inicia servidores MCP só quando uma ferramenta é realmente chamada.",
        why: "Com 12 servidores reais, uma sessão de IA ociosa cai de cerca de 1,1 GB para cerca de 41 MB de memória.",
        detail:
          "Responde a listagem de ferramentas a partir do cache, sobe cada servidor na primeira chamada real e o encerra após 30 minutos ocioso. Importa configurações do Claude Code, Gemini CLI, opencode, Cursor, VS Code e Windsurf. Binários assinados para seis plataformas.",
      },
      prospecta: {
        badge: "Em produção · Tepuyen",
        hook: "Prospecção B2B por e-mail assistida por IA, em que uma pessoa aprova cada mensagem.",
        why: "Times comerciais escalam a prospecção sem entregar sua reputação a um bot autônomo.",
        detail: "SaaS em produção da Tepuyen, o laboratório de software que cofundei. API em Rust (axum, sqlx, PostgreSQL) e cliente em Flutter.",
      },
      swell: {
        badge: "v1.3 · 5 pacotes",
        hook: "Um cliente nativo e rápido do TIDAL com reprodução Hi-Res bit-perfect.",
        why: "Toca FLAC de 24 bits/192 kHz sem alterações usando 61 MB de memória, contra 131 MB do cliente de referência no Linux.",
        detail:
          "Rust, GTK 4 e GStreamer, com layout adaptável de telas de celular a janelas amplas; o cache local mostra 1.295 favoritos 0,42 s após abrir. Pacotes para Flatpak, deb, rpm, macOS e Windows; AUR a caminho. Não oficial, sem afiliação com o TIDAL.",
      },
      "root-lease": {
        domain: "Segurança · Linux",
        hook: "Sudo temporário que vive só na RAM e expira sozinho.",
        why: "Dá acesso root a agentes e scripts por um período limitado, sem deixar regras permanentes de acesso sem senha em disco.",
        detail:
          "Aprovação com PIN (hash scrypt, bloqueio após 3 falhas) ou pelo celular via Countersign, onde o próprio root verifica a assinatura do telefone. Expira por timer do systemd e some ao reiniciar.",
      },
      eventus: {
        domain: "Plataforma · Go · Flutter",
        badge: "Em desenvolvimento",
        hook: "Uma plataforma centrada no mapa para descobrir eventos no Chile.",
        why: "Mostra em um mapa o que acontece por perto, em vez de espalhado pelas redes sociais.",
        detail: "Fundei e lidero a arquitetura: app em Flutter, backend em Go e PostgreSQL com PostGIS para consultas geoespaciais. Em desenvolvimento; a landing já está no ar.",
      },
      mousecraft: {
        domain: "Entrada · Rust",
        badge: "Inicial · v0.1",
        hook: "Remapeamento de botões do mouse por aplicativo, para Linux e Windows.",
        why: "Atribua qualquer botão a rolagem suave, atalhos, macros ou camadas, com um perfil diferente por aplicativo.",
        detail: "Um serviço leve em Rust faz o remapeamento e um app separado em GPUI edita os perfis. Versão inicial, testada no KDE Plasma 6.",
      },
      "uipath-monitor": {
        badge: "TCC · 2023",
        hook: "Monitoramento de robôs UiPath. Meu trabalho de conclusão de curso.",
        why: "Dá aos times de operação de RPA um só lugar para acompanhar o estado e as falhas dos robôs em todos os processos.",
        detail: "Três serviços: uma API REST em Go (Echo, GORM, PostgreSQL), um monitor que consulta a API do Orchestrator da UiPath e um front-end em Flutter.",
      },
    },
    contrib: {
      before: "Também contribuo com outros projetos, por exemplo com ",
      link: "uma correção aceita no High Tide",
      after: " que tira as chamadas de Discord RPC da thread principal do GTK.",
    },
  },
  principles: {
    index: "03",
    lead: "Quatro regras que sigo, em projetos de clientes e nos meus.",
    items: [
      {
        title: "Base estável, apostas pontuais",
        body: "Tecnologia comprovada para o que não pode falhar. Novidade só onde traz vantagem real, e sempre com caminho de volta.",
      },
      {
        title: "Segurança é parte da arquitetura",
        body: "Modelo de ameaças antes das funcionalidades. Segredos nunca passam por chat, logs ou arquivos de configuração; por isso existe o Countersign.",
      },
      {
        title: "Medir antes de afirmar",
        body: "Afirmações de desempenho vêm com números e método. Se não consigo medir, digo isso em vez de chutar.",
      },
      {
        title: "Deixar o time mais preparado",
        body: "Padrões, revisões e documentação, para que o sistema e quem o opera continuem bem depois que eu sair do projeto.",
      },
    ],
    results: [
      { value: "1,1 GB → 41 MB", text: "de memória com uma sessão de IA ociosa e 12 servidores MCP", source: "mcp-lazy" },
      { value: "131 MB → 61 MB", text: "de memória frente ao cliente de referência no Linux, com FLAC de 24 bits/192 kHz", source: "Swell" },
      { value: "0,42 s", text: "entre abrir o app e mostrar 1.295 favoritos do cache local", source: "Swell" },
    ],
  },
  experience: {
    index: "04",
    lead: "Cerca de cinco anos em funções sênior e de liderança técnica, além de trabalho independente desde 2015.",
    timeline: [
      {
        period: "Dez 2026 — hoje",
        role: "Cofundador, líder técnico",
        org: "Trevaska",
        href: "https://trevaska.com",
        body: "Consultoria de automação, software sob medida, IA e arquitetura para médias empresas no Chile.",
      },
      {
        period: "Nov 2026 — hoje",
        role: "Cofundador",
        org: "Tepuyen",
        href: "https://tepuyen.com",
        body: "Laboratório de software em nuvem. Construímos e operamos o Prospecta, um SaaS de prospecção com IA e aprovação humana.",
      },
      {
        period: "2024 — 2026",
        role: "Senior Solution Developer · Automation Developer",
        org: "Sisua Digital",
        body: "Construí o framework interno em Next.js 16 / React 19 / GraphQL usado como base dos projetos corporativos, e servidores MCP que dão aos agentes acesso à orquestração de RPA, chamados e gestão de projetos. Liderei o time de automação em integrações com SAP e Infor M3. Hoje como consultor externo.",
      },
      {
        period: "2021 — 2023",
        role: "Master Developer · Consultor",
        org: "MIRAGroup",
        body: "Tech lead em projetos corporativos de RPA: arquitetura, padrões, infraestrutura do UiPath Cloud e mentoria.",
      },
      {
        period: "2015 — hoje",
        role: "Engenheiro e consultor independente",
        org: "Autônomo",
        body: "Software para empresas, startups e clientes individuais: integração de ERP, dashboards, sincronização em tempo real, sistemas de estoque e modernização de legado.",
      },
    ],
    photoAlt: "Retrato de Nicolás Hidalgo ao ar livre na cordilheira dos Andes com neve",
    photoCaption: "Nicolás Hidalgo · Santiago, CL",
    stackTitle: "Stack que uso em produção",
    stack: [
      { group: "Front-end", items: "React 19, Next.js, TypeScript, Tailwind, Flutter" },
      { group: "Back-end", items: "Go, Rust, Node.js, Python, C# / .NET, Kotlin" },
      { group: "Dados e APIs", items: "PostgreSQL, Redis, GraphQL (Pothos, Apollo), Prisma, SQL Server" },
      { group: "Nuvem e infra", items: "Cloudflare Workers, Azure, AWS, GCP, Linux, systemd" },
      { group: "IA e automação", items: "MCP, Anthropic API, Gemini, UiPath, SAP, Infor M3" },
    ],
    education: "Engenharia de Computação e Telecomunicações · Universidad Finis Terrae. Disciplinas de 2018 a 2022, defesa do trabalho de conclusão em 2023.",
  },
  contact: {
    index: "05",
    title: "A próxima folha está em branco.",
    lead: "Precisa projetar, resgatar ou escalar um sistema? Conte sobre o sistema, o time e as restrições. Digo com franqueza se sou a pessoa certa.",
    emailLabel: "E-mail",
    overlap: "Em Santiago, Chile, no horário do Chile. É compatível com a costa leste dos EUA, o Brasil e quase toda a América Latina.",
    links: { github: "Código aberto", linkedin: "Trajetória" },
  },
  footer: {
    rights: "Nicolás Hidalgo Soto",
    built: "Feito com Astro e Three.js sobre Cloudflare Workers.",
  },
};

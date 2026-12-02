// Constantes e helpers compartilhados entre servidor (sanitização) e cliente (cálculos).

export const EVENTO = {
  nome: "Multiverso do Empreendedorismo",
  cliente: "Sebrae",
  festival: "CCXP 26",
  local: "São Paulo Expo",
  timeZone: "America/Sao_Paulo",
  fusoRotulo: "horário de Brasília",
}

/**
 * Primeiro dia com dados reais (YYYY-MM-DD, horário de Brasília). Tudo o que foi
 * registrado antes é teste e é descartado no servidor (app/lib/sanitize.ts).
 */
export const DADOS_DESDE = "2026-12-02"

/** Início de DADOS_DESDE em Brasília (UTC−3 o ano todo, sem horário de verão desde 2019) */
export const DADOS_DESDE_MS = Date.parse(`${DADOS_DESDE}T00:00:00-03:00`)

/** Intervalo de atualização automática do painel (ms) */
export const REFRESH_INTERVAL_MS = 60_000

// ------------------------------------------------------------
// Games (ativações)
// ------------------------------------------------------------

/**
 * As ativações têm nomes internos no Strapi (ex.: "Horda Empreendedora"), mas o app
 * mostra o nome público do game. Mesmo mapeamento do app multiversoempreendedorismo.com.br.
 * A cor de cada game é fixa (segue a entidade, nunca a posição) — paleta validada no fundo escuro.
 */
export const GAMES = {
  starter: {
    nome: "Trilha Games Starter",
    curto: "Starter",
    logo: "/ccxp/logo-starter.webp",
    cor: "#7aa812",
    padrao: /starter|paper\s*toy|miniatura/i,
  },
  liga: {
    nome: "Desafio Liga Jovem",
    curto: "Liga Jovem",
    logo: "/ccxp/logo-lj.webp",
    cor: "#e0409f",
    padrao: /liga\s*jovem|mistura/i,
  },
  pro: {
    nome: "Trilha Games Pro",
    curto: "Pro",
    logo: "/ccxp/logo-pro.webp",
    cor: "#10aade",
    padrao: /trilha\s*games?\s*pro|horda/i,
  },
} as const

export type GameKey = keyof typeof GAMES

/** Cor para ativações que não casam com nenhum game conhecido */
export const COR_OUTRA_ATIVACAO = "#8f6bff"

export function gameKeyDe(nomeInterno: string): GameKey | null {
  return (Object.keys(GAMES) as GameKey[]).find((k) => GAMES[k].padrao.test(nomeInterno)) ?? null
}

// ------------------------------------------------------------
// Datas no fuso do evento
// ------------------------------------------------------------

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: EVENTO.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
})

const cache = new Map<string, { dia: string; hora: number }>()

function parts(iso: string): { dia: string; hora: number } {
  const hit = cache.get(iso)
  if (hit) return hit
  const p = partsFormatter.formatToParts(new Date(iso))
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "00"
  const result = { dia: `${get("year")}-${get("month")}-${get("day")}`, hora: Number(get("hour")) }
  if (cache.size > 50_000) cache.clear()
  cache.set(iso, result)
  return result
}

/** "2026-12-03" no fuso do evento */
export const dayKey = (iso: string) => parts(iso).dia

/** 0–23 no fuso do evento */
export const hourOf = (iso: string) => parts(iso).hora

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]

/** "2026-12-03" → "03/12 qui" */
export function dayLabel(dia: string): string {
  const [y, m, d] = dia.split("-").map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()]
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")} ${weekday}`
}

/** Lista todos os dias entre dois YYYY-MM-DD (inclusive) */
export function daysBetween(inicio: string, fim: string): string[] {
  const out: string[] = []
  const [y1, m1, d1] = inicio.split("-").map(Number)
  const [y2, m2, d2] = fim.split("-").map(Number)
  const cur = new Date(Date.UTC(y1, m1 - 1, d1, 12))
  const end = new Date(Date.UTC(y2, m2 - 1, d2, 12))
  while (cur <= end && out.length < 366) {
    out.push(cur.toISOString().slice(0, 10))
    cur.setUTCDate(cur.getUTCDate() + 1)
  }
  return out
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: EVENTO.timeZone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: EVENTO.timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

/** "03/12" */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: EVENTO.timeZone, day: "2-digit", month: "2-digit" }).format(new Date(iso))
}

/** 28.827 ms → "29 s"; 104.455 ms → "1 min 44 s" */
export function formatDuracao(ms: number): string {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  const r = s % 60
  return r ? `${m} min ${r} s` : `${m} min`
}

// ------------------------------------------------------------
// Faixas etárias
// ------------------------------------------------------------

export const FAIXAS_ETARIAS = ["Menos de 18", "18 a 24", "25 a 34", "35 a 44", "45 a 59", "60 ou mais"] as const

export function faixaEtaria(idade: number): string {
  if (idade < 18) return FAIXAS_ETARIAS[0]
  if (idade <= 24) return FAIXAS_ETARIAS[1]
  if (idade <= 34) return FAIXAS_ETARIAS[2]
  if (idade <= 44) return FAIXAS_ETARIAS[3]
  if (idade <= 59) return FAIXAS_ETARIAS[4]
  return FAIXAS_ETARIAS[5]
}

export function idadeEm(nascimento: string, referencia = new Date()): number | null {
  const nasc = new Date(nascimento)
  if (Number.isNaN(nasc.getTime())) return null
  let idade = referencia.getUTCFullYear() - nasc.getUTCFullYear()
  const m = referencia.getUTCMonth() - nasc.getUTCMonth()
  if (m < 0 || (m === 0 && referencia.getUTCDate() < nasc.getUTCDate())) idade--
  // Descarta datas de placeholder e valores absurdos
  if (idade < 5 || idade > 110) return null
  return idade
}

// ------------------------------------------------------------
// Miniatura (paper toy): rótulos das opções do editor do app
// ------------------------------------------------------------

/** Categorias do editor exibidas no painel (chave em `configuracao` → rótulo) */
export const MINIATURA_CATEGORIAS: { chave: string; rotulo: string; ignorar?: string[] }[] = [
  { chave: "hair", rotulo: "Cabelo" },
  { chave: "top", rotulo: "Roupa" },
  { chave: "bottom", rotulo: "Calça" },
  { chave: "glasses", rotulo: "Óculos" },
  { chave: "head", rotulo: "Cabeça" },
  { chave: "beard", rotulo: "Barba" },
  { chave: "extras", rotulo: "Extras" },
]

/** Acessórios booleanos (x_*) agrupados em "Extras" */
export const MINIATURA_EXTRAS: Record<string, string> = {
  x_badge: "Crachá",
  x_tie: "Gravata",
  x_scarf: "Cachecol",
  x_necklace: "Colar",
  x_backpack: "Mochila",
  x_cape: "Capa",
  x_bag: "Bolsa",
  x_watch: "Relógio",
  x_wrist: "Pulseira",
  x_pins: "Pins",
}

/** Rótulos das opções (mesmos textos do editor da Miniatura, em caixa de frase) */
const OPCOES: Record<string, string> = {
  afro: "Black power",
  arched: "Arqueada",
  bald: "Careca",
  balding: "Entradas",
  bandana: "Bandana",
  bangs: "Franja",
  beanie: "Touca",
  blazer: "Blazer",
  bob: "Chanel",
  bolt: "Raio",
  boot: "Bota",
  braids: "Tranças",
  browline: "Retrô",
  bun: "Coque",
  butterfly: "Borboleta",
  buzz: "Raspado",
  cap: "Boné",
  cat: "Gatinho",
  circle: "Circular",
  controller: "Jogo",
  curly: "Cacheado",
  dress: "Vestido",
  geometric: "Geométrico",
  goatee: "Cavanhaque",
  goggle: "Redondo grosso",
  headband: "Faixa",
  headphones: "Fone",
  hijab: "Hijab",
  hoodie: "Moletom",
  jacket: "Jaqueta",
  jogger: "Jogger",
  loafer: "Sapato",
  locs: "Dreads",
  mohawk: "Moicano",
  mustache: "Bigode",
  overall: "Macacão",
  oversized: "Grande",
  pants: "Calça",
  pilot: "Aviador",
  polo: "Polo",
  pony: "Rabo de cavalo",
  ponyhigh: "Rabo alto",
  quiff: "Topete",
  rectangle: "Retangular",
  round: "Redondo",
  short: "Curto",
  shorts: "Bermuda",
  sidepart: "Risca",
  skirt: "Saia",
  sneaker: "Tênis",
  soul: "Pintinha",
  spiky: "Espetado",
  stubble: "Por fazer",
  tee: "Camiseta",
  turban: "Turbante",
  wavy: "Ondulado",
}

/** "long" tem rótulos diferentes por categoria no editor */
const OPCOES_POR_CATEGORIA: Record<string, Record<string, string>> = {
  hair: { long: "Longo" },
  top: { long: "Manga longa" },
  beard: { long: "Longa" },
}

export function opcaoLabel(categoria: string, valor: string): string {
  if (valor === "none") return "Nenhum"
  return OPCOES_POR_CATEGORIA[categoria]?.[valor] ?? OPCOES[valor] ?? capitalize(valor.replace(/_/g, " "))
}

// ------------------------------------------------------------
// Rótulos diversos
// ------------------------------------------------------------

export const MODOS_PARTIDA: Record<string, string> = {
  totem: "Totem no estande",
  celular: "Celular",
}

export const modoPartidaLabel = (m: string) => MODOS_PARTIDA[m] ?? capitalize(m)

export const METODOS_CHECKIN: Record<string, string> = {
  estacao: "Estação do game",
  qr: "QR do promotor",
  ia: "Análise por IA",
  automatico: "Automática",
}

export const metodoLabel = (m: string) => METODOS_CHECKIN[m] ?? capitalize(m)

// ------------------------------------------------------------
// Meu Multiverso — vídeo com IA (schema "orquestrador")
// Rótulos iguais aos do app/painel do estande.
// ------------------------------------------------------------

/** Estilos do vídeo, na ordem em que aparecem no app. A imagem é a amostra do estilo no app. */
export const VIDEO_ESTILOS: Record<string, { rotulo: string; imagem: string }> = {
  anime: { rotulo: "Anime", imagem: "/ccxp/estilos/anime.webp" },
  pixelart: { rotulo: "Pixel art", imagem: "/ccxp/estilos/pixelart.webp" },
  creator: { rotulo: "Creator", imagem: "/ccxp/estilos/creator.webp" },
  colecionavel: { rotulo: "Vinil colecionável", imagem: "/ccxp/estilos/colecionavel.webp" },
}
export const videoEstiloLabel = (e: string) => VIDEO_ESTILOS[e]?.rotulo ?? (e === "manga" ? "Mangá" : capitalize(e))

/** Status da fila de geração */
export type VideoFase = "pronto" | "producao" | "erro"
export const VIDEO_STATUS: Record<string, { rotulo: string; fase: VideoFase }> = {
  QUEUED: { rotulo: "Na fila", fase: "producao" },
  IMAGE: { rotulo: "Gerando imagem", fase: "producao" },
  SCENE: { rotulo: "Gerando cenário", fase: "producao" },
  VIDEO: { rotulo: "Gerando vídeo", fase: "producao" },
  FINISHING: { rotulo: "Finalizando", fase: "producao" },
  READY: { rotulo: "Pronto", fase: "pronto" },
  FAILED: { rotulo: "Erro", fase: "erro" },
}
export const videoFase = (status: string): VideoFase => VIDEO_STATUS[status]?.fase ?? "producao"

/** Perguntas de múltipla escolha do quiz do vídeo (as de texto livre não saem do servidor) */
export const VIDEO_PERGUNTAS = [
  { chave: "superpoder", rotulo: "Superpoder empreendedor", eyebrow: "Quiz · superpoder" },
  { chave: "onde", rotulo: "Onde o negócio acontece", eyebrow: "Quiz · onde empreende" },
  { chave: "mostrar", rotulo: "O que o vídeo mostra", eyebrow: "Quiz · cena do vídeo" },
] as const
export type VideoPergunta = (typeof VIDEO_PERGUNTAS)[number]["chave"]

/** Etapas da geração (segundos, campo `timings`) */
export const VIDEO_ETAPAS = [
  { chave: "cenario", rotulo: "Imagem e cenário" },
  { chave: "video", rotulo: "Animação do vídeo" },
  { chave: "final", rotulo: "Finalização" },
] as const
export type VideoEtapa = (typeof VIDEO_ETAPAS)[number]["chave"]

/** "4 min 56 s" a partir de segundos */
export const formatSegundos = (s: number) => formatDuracao(s * 1000)

export function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

// ------------------------------------------------------------
// Números
// ------------------------------------------------------------

const intFmt = new Intl.NumberFormat("pt-BR")
const compactFmt = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 })

export const formatInt = (n: number) => intFmt.format(Math.round(n))

/** 1.284 / 12,9 mil / 4,2 mi */
export const formatCompact = (n: number) => (Math.abs(n) < 10_000 ? intFmt.format(Math.round(n)) : compactFmt.format(n))

export const formatPct = (n: number, digits = 0) =>
  `${n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`

/** plural(1, "partida") → "1 partida"; plural(3, "partida") → "3 partidas" */
export const plural = (n: number, singular: string, pluralForm = `${singular}s`) =>
  `${formatInt(n)} ${Math.round(n) === 1 ? singular : pluralForm}`

export const formatDecimal = (n: number, digits = 1) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })

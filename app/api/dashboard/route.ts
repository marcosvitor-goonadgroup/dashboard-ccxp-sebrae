import { gzipSync } from "node:zlib"
import { NextResponse } from "next/server"
import { sanitize } from "../../lib/sanitize"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"
export const maxDuration = 30

/**
 * Base da API multi-evento. Em desenvolvimento, aponte para a API local (ver .env.example):
 * CCXP_API_BASE=http://localhost:5000/api
 */
const API_BASE = (process.env.CCXP_API_BASE ?? "https://api-rac-n-play.vercel.app/api").replace(/\/+$/, "")
const EVENTO_API = "ccxp_sebrae"

/**
 * Só as tabelas que o painel usa. O /data/all lê as ~100 tabelas do Strapi uma a uma
 * (~30 s, o mesmo que o maxDuration da função); por tabela e em paralelo leva ~1–2 s.
 */
const TABELAS = [
  "up_users",
  "up_roles",
  "up_users_role_lnk",
  "eventos",
  "ativacoes",
  "checkins",
  "checkins_ativacao_lnk",
  "checkins_users_permissions_user_lnk",
  "partidas",
  "partidas_users_permissions_user_lnk",
  "transacoes_pontos",
  "transacoes_pontos_users_permissions_user_lnk",
  "paper_toys",
  "paper_toys_users_permissions_user_lnk",
  "exclusoes_validacao",
  "exclusoes_validacao_ativacao_lnk",
  "postos_staff",
]

/** Limite de linhas por tabela (o padrão da API é 100) */
const LIMITE_LINHAS = 1_000_000
/** Requisições simultâneas à API (cada uma pode abrir uma conexão nova com o banco) */
const CONCORRENCIA = 6
const TENTATIVAS = 3

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Busca uma tabela; a API às vezes falha ao abrir conexão com o banco, então tenta de novo */
async function buscarTabela(tabela: string): Promise<{ data: unknown[] }> {
  const url = `${API_BASE}/data/${tabela}?event=${EVENTO_API}&limit=${LIMITE_LINHAS}`
  let ultimoErro: unknown
  for (let i = 1; i <= TENTATIVAS; i++) {
    try {
      const res = await fetch(url, { cache: "no-store", headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success !== false && Array.isArray(json?.data)) {
        if (typeof json.total === "number" && json.total > json.data.length) {
          throw new Error(`tabela ${tabela} veio truncada (${json.data.length} de ${json.total})`)
        }
        return { data: json.data }
      }
      ultimoErro = new Error(`${tabela}: HTTP ${res.status}${json?.error ? ` · ${json.error}` : ""}`)
    } catch (err) {
      ultimoErro = err
    }
    if (i < TENTATIVAS) await espera(600 * i)
  }
  throw ultimoErro
}

async function buscarTabelas(): Promise<Record<string, { data: unknown[] }>> {
  const out: Record<string, { data: unknown[] }> = {}
  const fila = [...TABELAS]
  await Promise.all(
    Array.from({ length: CONCORRENCIA }, async () => {
      for (let t = fila.shift(); t; t = fila.shift()) out[t] = await buscarTabela(t)
    }),
  )
  return out
}

/** Evita bater na API de origem a cada refresh de cada pessoa olhando o painel */
const MEMO_TTL_MS = 20_000

interface Snapshot {
  at: number
  body: string
  /**
   * Corpo já comprimido. A Vercel limita a resposta de uma função a 4,5 MB; o JSON
   * cresce ~10× mais que a versão gzip (ex.: 3 MB → 300 KB no 2º dia do evento).
   */
  gz: Uint8Array
}

let memo: Snapshot | null = null
let inflight: Promise<Snapshot> | null = null

async function load(): Promise<Snapshot> {
  const raw = { tables: await buscarTabelas() }
  const body = JSON.stringify(sanitize(raw))
  return { at: Date.now(), body, gz: new Uint8Array(gzipSync(body)) }
}

/**
 * Padrão: envia o gzip como binário (application/gzip) e o navegador descompacta com
 * DecompressionStream. Não usamos Content-Encoding porque o Next.js remove esse
 * cabeçalho das respostas de rotas. `?formato=json` devolve o JSON sem compressão
 * (fallback para navegadores sem DecompressionStream e para depuração).
 */
function respond(req: Request, snap: Snapshot, extra: Record<string, string> = {}) {
  const cache = { "cache-control": "public, s-maxage=20, stale-while-revalidate=60", ...extra }
  if (new URL(req.url).searchParams.get("formato") === "json") {
    return new NextResponse(snap.body, { headers: { "content-type": "application/json; charset=utf-8", ...cache } })
  }
  return new NextResponse(snap.gz as BodyInit, { headers: { "content-type": "application/gzip", ...cache } })
}

export async function GET(req: Request) {
  try {
    if (!memo || Date.now() - memo.at > MEMO_TTL_MS) {
      inflight ??= load().finally(() => {
        inflight = null
      })
      memo = await inflight
    }
    return respond(req, memo)
  } catch (err) {
    console.error("[api/dashboard]", err)
    // Se já houver um snapshot anterior, serve ele em vez de derrubar o painel
    if (memo) return respond(req, memo, { "x-dashboard-stale": "1", "cache-control": "no-store" })
    return NextResponse.json({ error: "Não foi possível carregar os dados da API." }, { status: 502 })
  }
}

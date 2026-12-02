// Executado SOMENTE no servidor (rota /api/dashboard).
// Converte a resposta bruta da API (dump das tabelas do Strapi v5 do evento
// ccxp_sebrae) em um dataset enxuto e sem dados pessoais para o navegador.
//
// Particularidades do Strapi v5 tratadas aqui:
//  - Registros com "draft & publish" aparecem duas vezes (rascunho com
//    published_at = null e versão publicada), com o mesmo document_id.
//    Usamos sempre a versão publicada.
//  - Relações ficam em tabelas *_lnk, que podem estar incompletas; quando
//    existe um campo desnormalizado (ativacao_doc, chave, checkin_id,
//    chave_participante) ele é usado como alternativa.
//  - Contas de equipe (promotor, supervisor, resgate, totem) ficam em up_users
//    junto com os participantes; elas são excluídas de todas as métricas.
//
// Nunca saem daqui: nome, username, e-mail, CPF, telefone, senha, data de
// nascimento (vira faixa etária), dados bancários, o nome digitado na
// Miniatura, fotos/artes e identificadores de sessão ou dispositivo.
//
// Dados de teste: todo registro anterior a DADOS_DESDE (lib/evento.ts) é
// descartado aqui, antes de qualquer cálculo.
//
// Vídeos do "Meu Multiverso" (schema orquestrador, tabelas multiverse_videos
// e participant_photos): também não saem URLs/refs do vídeo, da cena e da
// selfie, taskId, nem as respostas de texto livre do quiz (podem conter nome).
// Os vetores de reconhecimento facial (face_embeddings) nem são buscados.

import type {
  CcxpDataset,
  Checkin,
  CheckinStatus,
  Evento,
  ExclusaoValidacao,
  Jogo,
  Miniatura,
  MiniaturaConfig,
  Partida,
  Participante,
  PostoStaff,
  Selfie,
  TransacaoPontos,
  Video,
} from "../types/dashboard.types"
import { COR_OUTRA_ATIVACAO, DADOS_DESDE_MS, GAMES, VIDEO_PERGUNTAS, faixaEtaria, gameKeyDe, idadeEm } from "./evento"

type Row = Record<string, any>
type Tables = Record<string, { count?: number; data?: Row[] } | undefined>

const PARTICIPANT_ROLE_TYPES = new Set(["authenticated"])

/** Campos da configuração da Miniatura que NÃO vão para o navegador */
const MINIATURA_CAMPOS_PRIVADOS = new Set(["name", "nome"])

const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""))
  return Number.isFinite(n) ? n : fallback
}

/** Registro feito a partir do primeiro dia real (antes disso é teste) */
const valido = (iso: unknown): boolean => {
  const t = typeof iso === "string" ? Date.parse(iso) : Number.NaN
  return Number.isFinite(t) && t >= DADOS_DESDE_MS
}

const intOrNull = (v: unknown): number | null => {
  const n = Number.parseInt(String(v ?? ""), 10)
  return Number.isFinite(n) ? n : null
}

/** Índice da versão publicada de cada documento (via document_id) */
function publishedIndex(rows: Row[]) {
  const publishedByDoc = new Map<string, Row>()
  for (const r of rows) if (r.published_at && r.document_id) publishedByDoc.set(r.document_id, r)
  const docById = new Map<number, string>()
  for (const r of rows) if (r.document_id) docById.set(r.id, r.document_id)
  return {
    published: Array.from(publishedByDoc.values()),
    byDoc: (doc: string | null | undefined) => (doc ? publishedByDoc.get(doc) : undefined),
    byAnyId: (id: number | null | undefined) => {
      if (id == null) return undefined
      const doc = docById.get(id)
      return doc ? publishedByDoc.get(doc) : undefined
    },
  }
}

/** Mapa a partir de uma tabela de ligação: chave → valor (primeiro encontrado) */
function linkMap(rows: Row[], from: string, to: string): Map<number, number> {
  const m = new Map<number, number>()
  for (const r of rows) if (r[from] != null && r[to] != null && !m.has(r[from])) m.set(r[from], r[to])
  return m
}

function normalizeStatus(s: unknown): CheckinStatus {
  const v = String(s ?? "").toLowerCase()
  if (v === "validado" || v === "aprovado" || v === "concluido") return "validado"
  if (v === "recusado" || v === "rejeitado" || v === "reprovado") return "recusado"
  return "pendente"
}

/**
 * Chave das transações de pontos:
 *   "checkin:<userId>:<doc da ativação>"
 *   "jogo:<userId>:<doc da ativação>:<sessão>"
 */
function parseChave(chave: unknown): { userId: number | null; doc: string | null } {
  if (typeof chave !== "string") return { userId: null, doc: null }
  const [, uid, doc] = chave.split(":")
  return { userId: intOrNull(uid), doc: doc || null }
}

const segundos = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Soma etapas opcionais (null se nenhuma existir) */
const somaSegundos = (...vs: (number | null)[]) => (vs.some((v) => v != null) ? vs.reduce<number>((s, v) => s + (v ?? 0), 0) : null)

/** Resposta de múltipla escolha: só texto curto; qualquer outra coisa vira null */
const opcao = (v: unknown): string | null => (typeof v === "string" && v.trim() && v.length <= 60 ? v.trim() : null)

function sanitizeVideo(r: Row): Video {
  const a: Row = r.answers && typeof r.answers === "object" ? r.answers : {}
  const tm: Row = r.timings && typeof r.timings === "object" ? r.timings : {}
  const respostas = {} as Video["respostas"]
  for (const { chave } of VIDEO_PERGUNTAS) respostas[chave] = opcao(a[chave])
  return {
    userId: intOrNull(r.participantId),
    status: String(r.status ?? "").toUpperCase(),
    estilo: String(r.style ?? "").toLowerCase(),
    criadoEm: r.createdAt,
    prontoEm: r.readyAt ?? null,
    reveladoEm: r.revealedAt ?? null,
    geracoes: num(r.generations, 1),
    erro: !!r.error,
    tempos: {
      // Fluxo com cena: "cena"; fluxo creator: "objetos" + "vazio"
      cenario: segundos(tm.cena) ?? somaSegundos(segundos(tm.objetos), segundos(tm.vazio)),
      video: segundos(tm.video),
      final: segundos(tm.final),
      total: segundos(tm.total),
    },
    respostas,
  }
}

function limparConfig(raw: unknown): MiniaturaConfig {
  const out: MiniaturaConfig = {}
  if (!raw || typeof raw !== "object") return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (MINIATURA_CAMPOS_PRIVADOS.has(k)) continue
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out[k] = v
  }
  return out
}

/**
 * @param raw.tables  tabelas do Strapi (schema padrão do evento)
 * @param raw.orquestrador  tabelas do schema "orquestrador"; ausente = vídeos indisponíveis
 */
export function sanitize(raw: any): CcxpDataset {
  const tables: Tables = raw?.tables ?? {}
  const t = (name: string): Row[] => tables[name]?.data ?? []
  const orq: Tables | null = raw?.orquestrador ?? null
  const o = (name: string): Row[] => orq?.[name]?.data ?? []

  // ---------- Papéis / participantes ----------
  const roleType = new Map<number, string>(t("up_roles").map((r) => [r.id, String(r.type ?? r.name ?? "").toLowerCase()]))
  const roleOfUser = linkMap(t("up_users_role_lnk"), "user_id", "role_id")

  const staffIds = new Set<number>()
  const contasTeste = new Set<number>()
  const participantes: Participante[] = []
  const hoje = new Date()

  for (const u of t("up_users")) {
    const role = roleOfUser.has(u.id) ? roleType.get(roleOfUser.get(u.id)!) : "authenticated"
    if (!role || !PARTICIPANT_ROLE_TYPES.has(role)) {
      staffIds.add(u.id)
      continue
    }
    if (!valido(u.created_at)) {
      // Conta criada no período de teste: nada dela entra, nem o que fizer depois
      contasTeste.add(u.id)
      continue
    }
    const idade = u.data_usuario ? idadeEm(u.data_usuario, hoje) : null
    participantes.push({
      id: u.id,
      criadoEm: u.created_at,
      faixaEtaria: idade != null ? faixaEtaria(idade) : null,
      aceitaSms: typeof u.aceita_sms === "boolean" ? u.aceita_sms : null,
      aceitouRegulamento: !!u.aceite_regulamento_em || !!u.aceite_regulamento_versao,
    })
  }

  /**
   * Só conta atividade de participantes reais (ou sem dono identificado): fora contas
   * de equipe e contas de teste (criadas antes de DADOS_DESDE).
   */
  const isStaff = (userId: number | null | undefined) => userId != null && (staffIds.has(userId) || contasTeste.has(userId))

  // ---------- Evento ----------
  const ev = publishedIndex(t("eventos")).published[0]
  const evento: Evento | null = ev
    ? { nome: ev.nome, inicio: ev.data_de_inicio ?? null, fim: ev.data_de_fim ?? null, status: ev.status_do_evento ?? null }
    : null

  // ---------- Games (ativações) ----------
  const ativ = publishedIndex(t("ativacoes"))
  const jogos: Jogo[] = ativ.published
    .map((a) => {
      const nomeInterno = String(a.nome ?? "Sem nome")
      const chave = gameKeyDe(nomeInterno)
      return {
        id: a.id,
        doc: a.document_id,
        nome: chave ? GAMES[chave].nome : nomeInterno,
        nomeInterno,
        chave,
        logo: chave ? GAMES[chave].logo : null,
        cor: chave ? GAMES[chave].cor : COR_OUTRA_ATIVACAO,
        pontos: num(a.pontuacao),
        ordem: num(a.ordem, 999),
        modoValidacao: String(a.modo_validacao ?? ""),
      }
    })
    .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))

  const jogoId = (doc?: string | null, anyId?: number | null) => (ativ.byDoc(doc) ?? ativ.byAnyId(anyId))?.id ?? null

  // ---------- Check-ins ----------
  const ckJogo = linkMap(t("checkins_ativacao_lnk"), "checkin_id", "ativacao_id")
  const ckUser = linkMap(t("checkins_users_permissions_user_lnk"), "checkin_id", "user_id")

  const checkins: Checkin[] = []
  for (const c of t("checkins")) {
    if (!c.published_at || !valido(c.created_at)) continue
    const userId = ckUser.get(c.id) ?? null
    if (isStaff(userId)) continue
    checkins.push({
      id: c.id,
      em: c.created_at,
      validadoEm: c.validado_em ?? null,
      status: normalizeStatus(c.status),
      metodo: String(c.metodo ?? "outro"),
      pontos: num(c.pontos_ganhos),
      jogoId: jogoId(c.ativacao_doc, ckJogo.get(c.id)),
      userId,
    })
  }

  // ---------- Partidas ----------
  const ptUser = linkMap(t("partidas_users_permissions_user_lnk"), "partida_id", "user_id")
  const partidas: Partida[] = []
  for (const p of publishedIndex(t("partidas")).published) {
    if (!valido(p.created_at)) continue
    const userId = ptUser.get(p.id) ?? (p.checkin_id != null ? ckUser.get(p.checkin_id) : undefined) ?? null
    if (isStaff(userId)) continue
    partidas.push({
      id: p.id,
      em: p.created_at,
      jogoId: jogoId(p.ativacao_doc),
      modo: String(p.modo ?? "outro"),
      score: num(p.score),
      duracaoMs: p.duracao_ms != null ? num(p.duracao_ms) : null,
      userId,
    })
  }

  // ---------- Transações de pontos ----------
  const txUser = linkMap(t("transacoes_pontos_users_permissions_user_lnk"), "transacao_pontos_id", "user_id")
  const transacoes: TransacaoPontos[] = []
  for (const r of t("transacoes_pontos")) {
    if (!r.published_at || !valido(r.created_at)) continue
    const chave = parseChave(r.chave)
    const userId = txUser.get(r.id) ?? chave.userId
    if (isStaff(userId)) continue
    transacoes.push({
      em: r.created_at,
      delta: num(r.delta),
      origem: String(r.origem ?? "outro"),
      userId,
      jogoId: chave.doc ? jogoId(chave.doc) : null,
      recorde: /recorde/i.test(String(r.descricao ?? "")),
    })
  }

  // ---------- Miniaturas (paper toys) ----------
  const mnUser = linkMap(t("paper_toys_users_permissions_user_lnk"), "paper_toy_id", "user_id")
  const miniaturas: Miniatura[] = []
  for (const m of publishedIndex(t("paper_toys")).published) {
    if (!valido(m.created_at)) continue
    const userId = mnUser.get(m.id) ?? intOrNull(m.chave_participante)
    if (isStaff(userId)) continue
    miniaturas.push({
      id: m.id,
      em: m.created_at,
      status: String(m.status ?? "sem status").toLowerCase(),
      finalizadaEm: m.finalizado_em ?? null,
      entregueEm: m.entregue_em ?? null,
      entregaAssistida: !!m.entrega_assistida,
      userId,
      config: limparConfig(m.configuracao),
    })
  }

  // ---------- Exclusões de validação (auditoria da equipe) ----------
  const exJogo = linkMap(t("exclusoes_validacao_ativacao_lnk"), "exclusao_validacao_id", "ativacao_id")
  const exclusoes: ExclusaoValidacao[] = publishedIndex(t("exclusoes_validacao"))
    .published.filter((e) => valido(e.created_at))
    .map((e) => ({
    em: e.created_at,
    jogoId: jogoId(null, exJogo.get(e.id)),
    pontos: num(e.pontos_removidos),
  }))

  // ---------- Postos de staff (estações) ----------
  const postos: PostoStaff[] = publishedIndex(t("postos_staff")).published.map((p) => ({
    nome: String(p.nome ?? "Posto"),
    ativo: !!p.ativo,
    vistoEm: p.visto_em ?? null,
    funcao: String(p.funcao ?? ""),
  }))

  // ---------- Meu Multiverso: vídeos com IA e selfies (orquestrador) ----------
  // participantId do orquestrador = id do up_users. Ids que não existem no Strapi
  // (conta apagada/teste) continuam contando; contas de equipe saem.
  const videos: Video[] = o("multiverse_videos")
    .filter((r) => valido(r.createdAt))
    .map(sanitizeVideo)
    .filter((v) => !isStaff(v.userId))
  const selfies: Selfie[] = o("participant_photos")
    .filter((p) => valido(p.createdAt))
    .map((p) => ({
      userId: intOrNull(p.participantId),
      em: p.createdAt,
      consentimentoImagem: p.consentImage === true,
      consentimentoBiometrico: p.consentBiometric === true,
      removida: !!p.deletedAt,
    }))
    .filter((p) => !isStaff(p.userId))

  return {
    geradoEm: new Date().toISOString(),
    evento,
    jogos,
    participantes,
    checkins,
    partidas,
    transacoes,
    miniaturas,
    exclusoes,
    postos,
    contasEquipeIgnoradas: staffIds.size,
    videosDisponiveis: orq != null,
    videos,
    selfies,
  }
}

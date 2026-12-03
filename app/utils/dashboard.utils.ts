// Cálculos do painel — rodam no navegador sobre o dataset já sanitizado.

import type {
  CategoriaMiniatura,
  CcxpDataset,
  CheckinStatus,
  Contagem,
  DashboardFilters,
  DashboardView,
  FilterOptions,
  FunnelStage,
  Jogo,
  LinhaRanking,
  ResumoJogo,
  Video,
  VideosView,
} from "../types/dashboard.types"
import {
  FAIXAS_ETARIAS,
  MINIATURA_CATEGORIAS,
  MINIATURA_EXTRAS,
  VIDEO_ESTILOS,
  VIDEO_ETAPAS,
  VIDEO_PERGUNTAS,
  VIDEO_STATUS,
  dayKey,
  dayLabel,
  daysBetween,
  hourOf,
  modoPartidaLabel,
  opcaoLabel,
  videoEstiloLabel,
  videoFase,
} from "../lib/evento"

export const EMPTY_FILTERS: DashboardFilters = { dia: "", jogoId: undefined }

export const hasAnyFilter = (f: DashboardFilters) => !!(f.dia || f.jogoId)

const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

function contar<T>(rows: T[], chave: (r: T) => string | null | undefined): Map<string, number> {
  const m = new Map<string, number>()
  for (const r of rows) {
    const k = chave(r)
    if (k == null) continue
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return m
}

/** Dias com algum registro, do primeiro ao último (preenchendo os vazios) */
function diasDoDataset(ds: CcxpDataset): string[] {
  const dias = new Set<string>()
  for (const p of ds.participantes) dias.add(dayKey(p.criadoEm))
  for (const p of ds.partidas) dias.add(dayKey(p.em))
  for (const c of ds.checkins) dias.add(dayKey(c.em))
  for (const m of ds.miniaturas) dias.add(dayKey(m.em))
  for (const v of ds.videos ?? []) dias.add(dayKey(v.criadoEm))
  const ord = Array.from(dias).sort()
  if (ord.length === 0) return []
  return daysBetween(ord[0], ord[ord.length - 1])
}

export function getFilterOptions(ds: CcxpDataset): FilterOptions {
  return {
    dias: diasDoDataset(ds).map((d) => ({ valor: d, rotulo: dayLabel(d) })),
    jogos: jogosDoPainel(ds),
  }
}

/**
 * Games que aparecem no painel (cards e filtro). O Trilha Games Starter é a etapa da
 * Miniatura, sem partidas nem check-ins no app: só aparece se passar a ter atividade
 * (a Miniatura tem a própria seção). Ativações desconhecidas só com atividade.
 */
function jogosDoPainel(ds: CcxpDataset): Jogo[] {
  const ativos = new Set(jogosJogaveis(ds).map((j) => j.id))
  return ds.jogos.filter((j) => ativos.has(j.id) || (j.chave != null && j.chave !== "starter"))
}

/** Seção "Meu Multiverso" — vídeos com IA (seguem só o filtro de dia) */
function calcularVideos(ds: CcxpDataset, videos: Video[], dia: string): VideosView {
  const prontos = videos.filter((v) => videoFase(v.status) === "pronto")
  const comDado = (xs: (number | null)[]) => xs.filter((x): x is number => x != null && x > 0)

  // Estilos: sempre os 4 do app (mesmo com zero), depois qualquer estilo novo
  const porEstilo = contar(videos, (v) => v.estilo || null)
  const chavesEstilo = [...Object.keys(VIDEO_ESTILOS), ...Array.from(porEstilo.keys()).filter((k) => !VIDEO_ESTILOS[k])]
  const estilos = chavesEstilo
    .map((k) => ({ chave: k, rotulo: videoEstiloLabel(k), total: porEstilo.get(k) ?? 0, imagem: VIDEO_ESTILOS[k]?.imagem ?? null }))
    .sort((a, b) => b.total - a.total)

  const porStatus = contar(videos, (v) => v.status)
  const ordemStatus = Object.keys(VIDEO_STATUS)
  const fila = Array.from(porStatus)
    .map(([k, total]) => ({ chave: k, rotulo: VIDEO_STATUS[k]?.rotulo ?? k, total }))
    .sort((a, b) => (ordemStatus.indexOf(a.chave) + 1 || 99) - (ordemStatus.indexOf(b.chave) + 1 || 99))

  const respostas = VIDEO_PERGUNTAS.map(({ chave, rotulo, eyebrow }) => {
    const c = contar(videos, (v) => v.respostas[chave])
    return {
      chave,
      rotulo,
      eyebrow,
      opcoes: Array.from(c, ([k, total]) => ({ chave: k, rotulo: k, total })).sort((a, b) => b.total - a.total),
      respondidas: videos.filter((v) => v.respostas[chave]).length,
    }
  })

  const selfies = (ds.selfies ?? []).filter((s) => !dia || dayKey(s.em) === dia)
  const ativas = selfies.filter((s) => !s.removida)

  return {
    disponivel: !!ds.videosDisponiveis,
    total: videos.length,
    prontos: prontos.length,
    emProducao: videos.filter((v) => videoFase(v.status) === "producao").length,
    falharam: videos.filter((v) => videoFase(v.status) === "erro").length,
    revelados: prontos.filter((v) => v.reveladoEm).length,
    refeitos: videos.filter((v) => v.geracoes > 1).length,
    pessoas: new Set(videos.map((v) => (v.userId != null ? `u${v.userId}` : `v${v.criadoEm}`))).size,
    tempoMedio: media(comDado(prontos.map((v) => v.tempos.total))),
    estilos,
    fila,
    etapas: VIDEO_ETAPAS.map(({ chave, rotulo }) => ({ chave, rotulo, media: media(comDado(prontos.map((v) => v.tempos[chave]))) })),
    respostas,
    selfies: {
      total: ativas.length,
      biometria: ativas.filter((s) => s.consentimentoBiometrico).length,
      imagem: ativas.filter((s) => s.consentimentoImagem).length,
      removidas: selfies.length - ativas.length,
    },
  }
}

/** Games que de fato têm partidas ou check-ins (a Miniatura/Starter pode não ter) */
function jogosJogaveis(ds: CcxpDataset): Jogo[] {
  const usados = new Set<number>()
  for (const p of ds.partidas) if (p.jogoId != null) usados.add(p.jogoId)
  for (const c of ds.checkins) if (c.jogoId != null) usados.add(c.jogoId)
  return ds.jogos.filter((j) => usados.has(j.id))
}

export function computeDashboard(ds: CcxpDataset, f: DashboardFilters): DashboardView {
  const noDia = (iso: string | null | undefined) => !f.dia || (!!iso && dayKey(iso) === f.dia)
  const noJogo = (id: number | null) => !f.jogoId || id === f.jogoId
  const recorte = hasAnyFilter(f)

  // ---------- Atividade no recorte ----------
  const partidas = ds.partidas.filter((p) => noDia(p.em) && noJogo(p.jogoId))
  const checkins = ds.checkins.filter((c) => noDia(c.em) && noJogo(c.jogoId))
  const transacoes = ds.transacoes.filter((t) => noDia(t.em) && noJogo(t.jogoId))
  // Miniaturas não pertencem a um game: seguem só o filtro de dia
  const miniaturas = ds.miniaturas.filter((m) => noDia(m.em))
  // Vídeos também não são de um game: seguem só o filtro de dia
  const videosDs = ds.videos ?? []
  const videos = videosDs.filter((v) => noDia(v.criadoEm))
  const fizeramVideo = new Set<number>()
  for (const v of videos) if (v.userId != null) fizeramVideo.add(v.userId)

  const jogaram = new Set<number>()
  for (const p of partidas) if (p.userId != null) jogaram.add(p.userId)
  for (const c of checkins) if (c.userId != null) jogaram.add(c.userId)

  const criaramMiniatura = new Set<number>()
  for (const m of miniaturas) if (m.userId != null) criaramMiniatura.add(m.userId)

  // ---------- Base de participantes ----------
  // Sem filtro: todos os cadastros. Com filtro: quem teve atividade no recorte
  // (game jogado, check-in ou — sem filtro de game — Miniatura criada / cadastro no dia).
  const ativosNoRecorte = new Set<number>(jogaram)
  if (!f.jogoId) {
    for (const id of criaramMiniatura) ativosNoRecorte.add(id)
    for (const id of fizeramVideo) ativosNoRecorte.add(id)
    if (f.dia) for (const p of ds.participantes) if (dayKey(p.criadoEm) === f.dia) ativosNoRecorte.add(p.id)
  }
  const base = recorte ? ds.participantes.filter((p) => ativosNoRecorte.has(p.id)) : ds.participantes
  const baseIds = new Set(base.map((p) => p.id))

  // ---------- KPIs ----------
  const status: Record<CheckinStatus, number> = { validado: 0, pendente: 0, recusado: 0 }
  for (const c of checkins) status[c.status]++

  const maior = partidas.reduce<(typeof partidas)[number] | null>((best, p) => (!best || p.score > best.score ? p : best), null)

  const kpis = {
    participantes: base.length,
    jogadores: Array.from(jogaram).filter((id) => baseIds.has(id)).length,
    partidas: partidas.length,
    partidasTotem: partidas.filter((p) => p.modo === "totem").length,
    checkinsValidados: status.validado,
    checkinsPendentes: status.pendente,
    checkinsRecusados: status.recusado,
    miniaturas: miniaturas.length,
    miniaturaEJogou: Array.from(criaramMiniatura).filter((id) => jogaram.has(id)).length,
    pontos: transacoes.reduce((s, t) => s + (t.delta > 0 ? t.delta : 0), 0),
    recordes: transacoes.filter((t) => t.recorde).length,
    maiorScore: maior ? { score: maior.score, jogoId: maior.jogoId, duracaoMs: maior.duracaoMs, em: maior.em } : null,
  }

  // ---------- Funil ----------
  const jogaveis = jogosJogaveis(ds)
  const jogosPorUsuario = new Map<number, Set<number>>()
  for (const p of partidas) if (p.userId != null && p.jogoId != null) (jogosPorUsuario.get(p.userId) ?? jogosPorUsuario.set(p.userId, new Set()).get(p.userId)!).add(p.jogoId)
  for (const c of checkins) if (c.userId != null && c.jogoId != null) (jogosPorUsuario.get(c.userId) ?? jogosPorUsuario.set(c.userId, new Set()).get(c.userId)!).add(c.jogoId)


  const funil: FunnelStage[] = [
    { etapa: "Cadastro", descricao: recorte ? "Participantes com atividade no recorte" : "Contas criadas no app", total: base.length },
    {
      etapa: "Criou a Miniatura",
      descricao: "Montou o avatar paper toy no app",
      total: base.filter((p) => criaramMiniatura.has(p.id)).length,
    },
    { etapa: "Jogou um game", descricao: "Ao menos uma partida ou check-in", total: base.filter((p) => jogaram.has(p.id)).length },
  ]
  if (!f.jogoId && jogaveis.length > 1) {
    funil.push({
      etapa: `Jogou os ${jogaveis.length} games`,
      descricao: jogaveis.map((j) => j.nome).join(" + "),
      total: base.filter((p) => (jogosPorUsuario.get(p.id)?.size ?? 0) >= jogaveis.length).length,
    })
  }
  if (ds.videosDisponiveis) {
    funil.push({
      etapa: "Gerou o vídeo do Multiverso",
      descricao: "Selfie + quiz que viram um vídeo com IA",
      total: base.filter((p) => fizeramVideo.has(p.id)).length,
    })
  }

  // ---------- Série diária (ignora o filtro de dia) ----------
  const pdJogo = ds.partidas.filter((p) => noJogo(p.jogoId))
  const cadDia = contar(ds.participantes, (p) => dayKey(p.criadoEm))
  const partDia = contar(pdJogo, (p) => dayKey(p.em))
  const minDia = contar(ds.miniaturas, (m) => dayKey(m.em))
  const vidDia = contar(videosDs, (v) => dayKey(v.criadoEm))
  const partDiaJogo = new Map<string, Record<number, number>>()
  for (const p of pdJogo) {
    if (p.jogoId == null) continue
    const d = dayKey(p.em)
    const rec = partDiaJogo.get(d) ?? partDiaJogo.set(d, {}).get(d)!
    rec[p.jogoId] = (rec[p.jogoId] ?? 0) + 1
  }
  const diario = diasDoDataset(ds).map((d) => ({
    dia: d,
    rotulo: dayLabel(d),
    cadastros: cadDia.get(d) ?? 0,
    partidas: partDia.get(d) ?? 0,
    partidasPorJogo: partDiaJogo.get(d) ?? {},
    miniaturas: minDia.get(d) ?? 0,
    videos: vidDia.get(d) ?? 0,
  }))

  // ---------- Games ----------
  const doPainel = jogosDoPainel(ds)
  const jogosExibidos = f.jogoId ? doPainel.filter((j) => j.id === f.jogoId) : doPainel
  const jogos: ResumoJogo[] = jogosExibidos.map((jogo) => {
    const ps = partidas.filter((p) => p.jogoId === jogo.id)
    const cs = checkins.filter((c) => c.jogoId === jogo.id)
    const jog = new Set<number>()
    for (const p of ps) if (p.userId != null) jog.add(p.userId)
    for (const c of cs) if (c.userId != null) jog.add(c.userId)
    return {
      jogo,
      partidas: ps.length,
      jogadores: jog.size,
      checkinsValidados: cs.filter((c) => c.status === "validado").length,
      checkinsPendentes: cs.filter((c) => c.status === "pendente").length,
      recorde: ps.length ? Math.max(...ps.map((p) => p.score)) : null,
      scoreMedio: media(ps.map((p) => p.score)),
      duracaoMediaMs: media(ps.map((p) => p.duracaoMs).filter((d): d is number => d != null)),
      pontos: transacoes.filter((t) => t.jogoId === jogo.id).reduce((s, t) => s + Math.max(0, t.delta), 0),
    }
  })

  // ---------- Ranking: melhor pontuação de cada pessoa em cada game ----------
  const jogoPorId = new Map(ds.jogos.map((j) => [j.id, j]))
  const melhores = new Map<string, { p: (typeof partidas)[number]; tentativas: number }>()
  for (const p of partidas) {
    const k = p.userId != null ? `${p.userId}:${p.jogoId}` : `p${p.id}`
    const cur = melhores.get(k)
    if (!cur) melhores.set(k, { p, tentativas: 1 })
    else {
      cur.tentativas++
      if (p.score > cur.p.score) cur.p = p
    }
  }
  const ranking: LinhaRanking[] = Array.from(melhores.values())
    .sort((a, b) => b.p.score - a.p.score || (a.p.duracaoMs ?? 0) - (b.p.duracaoMs ?? 0))
    .slice(0, 10)
    .map(({ p, tentativas }, i) => ({
      posicao: i + 1,
      jogo: p.jogoId != null ? (jogoPorId.get(p.jogoId) ?? null) : null,
      score: p.score,
      duracaoMs: p.duracaoMs,
      modo: p.modo,
      em: p.em,
      tentativas,
    }))

  // ---------- Partidas por hora (por game) ----------
  const horasComDado = partidas.map((p) => hourOf(p.em))
  const hMin = Math.min(10, ...horasComDado)
  const hMax = Math.max(21, ...horasComDado)
  const partidasPorHora = Array.from({ length: hMax - hMin + 1 }, (_, i) => {
    const h = hMin + i
    const doHorario = partidas.filter((p) => hourOf(p.em) === h)
    const porJogo: Record<number, number> = {}
    for (const p of doHorario) if (p.jogoId != null) porJogo[p.jogoId] = (porJogo[p.jogoId] ?? 0) + 1
    return { hora: `${String(h).padStart(2, "0")}h`, porJogo, total: doHorario.length }
  })

  const modos: Contagem[] = Array.from(contar(partidas, (p) => p.modo))
    .map(([chave, total]) => ({ chave, rotulo: modoPartidaLabel(chave), total }))
    .sort((a, b) => b.total - a.total)

  // ---------- Miniaturas: estilos escolhidos ----------
  const miniaturaCategorias: CategoriaMiniatura[] = MINIATURA_CATEGORIAS.map(({ chave, rotulo }) => {
    let opcoes: Contagem[]
    if (chave === "extras") {
      const m = new Map<string, number>()
      let semExtra = 0
      for (const mn of miniaturas) {
        const extras = Object.keys(MINIATURA_EXTRAS).filter((k) => mn.config[k] === true)
        if (extras.length === 0) semExtra++
        for (const k of extras) m.set(k, (m.get(k) ?? 0) + 1)
      }
      opcoes = Array.from(m).map(([k, total]) => ({ chave: k, rotulo: MINIATURA_EXTRAS[k], total }))
      if (semExtra) opcoes.push({ chave: "none", rotulo: "Sem extras", total: semExtra })
    } else {
      opcoes = Array.from(contar(miniaturas, (mn) => (mn.config[chave] != null ? String(mn.config[chave]) : null))).map(([k, total]) => ({
        chave: k,
        rotulo: opcaoLabel(chave, k),
        total,
      }))
    }
    // "Nenhum" sempre por último, para não roubar o destaque das escolhas
    opcoes.sort((a, b) => Number(a.chave === "none") - Number(b.chave === "none") || b.total - a.total)
    return { chave, rotulo, opcoes }
  })

  // ---------- Público ----------
  const cadastrosRecorte = ds.participantes.filter((p) => noDia(p.criadoEm))
  const horasCad = cadastrosRecorte.map((p) => hourOf(p.criadoEm))
  const cMin = Math.min(10, ...horasCad)
  const cMax = Math.max(21, ...horasCad)
  const cadHora = contar(cadastrosRecorte, (p) => String(hourOf(p.criadoEm)))
  const cadastrosPorHora = Array.from({ length: cMax - cMin + 1 }, (_, i) => ({
    hora: `${String(cMin + i).padStart(2, "0")}h`,
    total: cadHora.get(String(cMin + i)) ?? 0,
  }))

  const faixaCount = contar(base, (p) => p.faixaEtaria)
  const faixas: Contagem[] = FAIXAS_ETARIAS.map((fx) => ({ chave: fx, rotulo: fx, total: faixaCount.get(fx) ?? 0 }))
  const faixasInformadas = base.filter((p) => p.faixaEtaria).length

  const optinSms = {
    sim: base.filter((p) => p.aceitaSms === true).length,
    nao: base.filter((p) => p.aceitaSms === false).length,
    semResposta: base.filter((p) => p.aceitaSms == null).length,
  }

  // ---------- Operação ----------
  const exclusoes = ds.exclusoes.filter((e) => noDia(e.em) && noJogo(e.jogoId))

  return {
    recorte,
    kpis,
    funil,
    diario,
    jogos,
    jogosComPartidas: ds.jogos.filter((j) => noJogo(j.id) && ds.partidas.some((p) => p.jogoId === j.id)),
    ranking,
    partidasPorHora,
    modos,
    statusCheckins: status,
    miniaturaCategorias,
    cadastrosPorHora,
    faixas,
    faixasInformadas,
    optinSms,
    regulamento: { aceitou: base.filter((p) => p.aceitouRegulamento).length, total: base.length },
    videos: calcularVideos(ds, videos, f.dia),
    operacao: {
      postosAtivos: ds.postos.filter((p) => p.ativo).length,
      postosTotal: ds.postos.length,
      exclusoes: exclusoes.length,
      pontosRemovidos: exclusoes.reduce((s, e) => s + e.pontos, 0),
    },
  }
}

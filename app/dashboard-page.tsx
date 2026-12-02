"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { CcxpDataset, DashboardFilters } from "./types/dashboard.types"
import { EMPTY_FILTERS, computeDashboard, getFilterOptions } from "./utils/dashboard.utils"
import { DADOS_DESDE, EVENTO, REFRESH_INTERVAL_MS, dayLabel, formatCompact, formatDuracao, formatInt, formatPct, plural } from "./lib/evento"
import { NEUTRO, SERIES, ordinalSteps } from "./components/dashboard/chartTheme"
import Background from "./components/dashboard/Background"
import Header from "./components/dashboard/Header"
import Hero from "./components/dashboard/Hero"
import MetricCard from "./components/dashboard/MetricCard"
import ChartCard from "./components/dashboard/ChartCard"
import LineChartComponent from "./components/dashboard/LineChartComponent"
import RankedBars from "./components/dashboard/RankedBars"
import FunnelCard from "./components/dashboard/FunnelCard"
import GameCards from "./components/dashboard/GameCards"
import RankingCard from "./components/dashboard/RankingCard"
import CheckinStatusCard from "./components/dashboard/CheckinStatusCard"
import MiniaturaCard from "./components/dashboard/MiniaturaCard"
import FilterOffcanvas from "./components/dashboard/FilterOffcanvas"
import VideoSection from "./components/dashboard/VideoSection"
import Icon from "./components/dashboard/Icon"

const DATA_URL = "/api/dashboard"

/** Baixa o dataset compactado (gzip) e descompacta no navegador; sem suporte, pede o JSON puro. */
async function fetchDataset(): Promise<CcxpDataset> {
  const suportaGzip = typeof DecompressionStream !== "undefined"
  const res = await fetch(suportaGzip ? DATA_URL : `${DATA_URL}?formato=json`, { cache: "no-store" })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (res.body && res.headers.get("content-type")?.includes("application/gzip")) {
    return new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).json()
  }
  return res.json()
}

export default function Dashboard() {
  const [dataset, setDataset] = useState<CcxpDataset | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [atualizando, setAtualizando] = useState(false)
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const carregando = useRef(false)

  const carregar = useCallback(async () => {
    if (carregando.current) return
    carregando.current = true
    setAtualizando(true)
    try {
      setDataset(await fetchDataset())
      setErro(null)
    } catch (err) {
      // warn (não error): a falha já aparece na tela e não deve abrir o overlay do Next em dev
      console.warn("Dashboard: falha ao carregar os dados", err)
      setErro("Não foi possível atualizar os dados agora.")
    } finally {
      carregando.current = false
      setAtualizando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") carregar()
    }, REFRESH_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [carregar])

  // Sem nenhum dado ainda e com erro: tenta de novo logo, sem esperar o ciclo de 60 s
  useEffect(() => {
    if (dataset || !erro) return
    const id = window.setTimeout(carregar, 10_000)
    return () => window.clearTimeout(id)
  }, [dataset, erro, carregar])

  const options = useMemo(() => (dataset ? getFilterOptions(dataset) : null), [dataset])
  const view = useMemo(() => (dataset ? computeDashboard(dataset, filters) : null), [dataset, filters])

  const closeFilters = useCallback(() => setIsFilterOpen(false), [])

  if (!dataset || !view || !options) {
    return (
      <>
        <Background />
        <div className="loading">
          {erro ? (
            <div className="card" style={{ maxWidth: 420 }}>
              <h3 style={{ marginBottom: 8 }}>Não foi possível abrir o portal</h3>
              <p style={{ color: "var(--muted)", marginBottom: 20 }}>Verifique a conexão com a API e tente de novo.</p>
              <button className="btn" onClick={carregar}>
                <span>Tentar novamente</span>
              </button>
            </div>
          ) : (
            <div>
              <div className="portal-loader" aria-hidden>
                <span />
                <span />
                <span />
              </div>
              <div className="loading-title">Abrindo o multiverso…</div>
            </div>
          )}
        </div>
      </>
    )
  }

  const { kpis } = view
  const jogoPorId = new Map(dataset.jogos.map((j) => [j.id, j]))
  const nomeJogo = (id?: number) => (id != null ? jogoPorId.get(id)?.nome : undefined)

  const chips = [
    filters.jogoId && { k: "jogo", label: `Game: ${nomeJogo(filters.jogoId) ?? filters.jogoId}`, clear: { jogoId: undefined } },
    filters.dia && { k: "dia", label: `Dia: ${dayLabel(filters.dia)}`, clear: { dia: "" } },
  ].filter(Boolean) as { k: string; label: string; clear: Partial<DashboardFilters> }[]

  const pctJogaram = kpis.participantes ? (kpis.jogadores / kpis.participantes) * 100 : 0
  const pctTotem = kpis.partidas ? (kpis.partidasTotem / kpis.partidas) * 100 : 0
  const recordeJogo = kpis.maiorScore?.jogoId != null ? jogoPorId.get(kpis.maiorScore.jogoId) : undefined

  const seriesJogos = view.jogosComPartidas
  const faixasInformadas = view.faixas.filter((f) => f.total > 0)
  const coresFaixa = ordinalSteps(view.faixas.length)
  const { optinSms, regulamento, operacao } = view
  const totalOptin = optinSms.sim + optinSms.nao + optinSms.semResposta
  const comVideos = dataset.videosDisponiveis && (dataset.videos?.length ?? 0) > 0

  return (
    <>
      <Background />
      <main className={`page ${atualizando ? "is-refreshing" : ""}`}>
        <Header
          atualizadoEm={dataset.geradoEm}
          atualizando={atualizando}
          desatualizado={!!erro}
          filtrosAtivos={chips.length}
          onRefresh={carregar}
          onOpenFilters={() => setIsFilterOpen(true)}
        />

        <Hero evento={dataset.evento} />

        {chips.length > 0 && (
          <div className="filter-bar" aria-label="Filtros ativos">
            <span style={{ fontWeight: 700 }}>Filtrando por:</span>
            {chips.map((c) => (
              <button key={c.k} type="button" className="chip" onClick={() => setFilters({ ...filters, ...c.clear })} aria-label={`Remover filtro ${c.label}`}>
                {c.label}
                <span aria-hidden>×</span>
              </button>
            ))}
            <button type="button" className="link-btn" onClick={() => setFilters(EMPTY_FILTERS)}>
              Limpar tudo
            </button>
          </div>
        )}

        {/* ---------------- KPIs ---------------- */}
        <div className="kpi-grid">
          <MetricCard
            tone="destaque"
            icon="usuarios"
            label={view.recorte ? "Participantes no recorte" : "Participantes"}
            value={formatCompact(kpis.participantes)}
            sub={
              <>
                <strong>{formatPct(pctJogaram)}</strong> já jogaram algum game
              </>
            }
          />
          <MetricCard
            icon="controle"
            accent="#3dd9ff"
            delay={60}
            label="Partidas jogadas"
            value={formatCompact(kpis.partidas)}
            sub={
              <>
                <strong>{plural(kpis.jogadores, "jogador", "jogadores")}</strong> · {formatPct(pctTotem)} no totem
              </>
            }
          />
          <MetricCard
            icon="check"
            accent="#c6f432"
            delay={120}
            label="Check-ins validados"
            value={formatCompact(kpis.checkinsValidados)}
            sub={
              <>
                <strong>{formatInt(kpis.checkinsPendentes)}</strong> pendentes · <strong>{formatInt(kpis.checkinsRecusados)}</strong> recusados
              </>
            }
          />
          <MetricCard
            icon="miniatura"
            accent="#7aa812"
            delay={180}
            label="Miniaturas criadas"
            value={formatCompact(kpis.miniaturas)}
            sub={
              <>
                <strong>{formatInt(kpis.miniaturasEntregues)}</strong> {kpis.miniaturasEntregues === 1 ? "retirada" : "retiradas"} no estande
              </>
            }
          />
          <MetricCard
            icon="raio"
            accent="#ffd23f"
            delay={240}
            label="Pontos distribuídos"
            value={formatCompact(kpis.pontos)}
            sub={
              <>
                <strong>{plural(kpis.recordes, "recorde pessoal", "recordes pessoais")}</strong> batidos
              </>
            }
          />
          <MetricCard
            icon="trofeu"
            accent="#ff2bd6"
            delay={300}
            label="Maior pontuação"
            value={kpis.maiorScore ? formatCompact(kpis.maiorScore.score) : "–"}
            sub={
              kpis.maiorScore ? (
                <>
                  <strong>{recordeJogo?.nome ?? "Game"}</strong>
                  {kpis.maiorScore.duracaoMs != null && ` · em ${formatDuracao(kpis.maiorScore.duracaoMs)}`}
                </>
              ) : (
                "Nenhuma partida no recorte"
              )
            }
          />
        </div>

        {view.recorte && (
          <div className="note" style={{ marginTop: 14 }}>
            <Icon name="info" size={18} />
            <span>
              Com filtro ativo, &quot;participantes&quot; são as pessoas com atividade no recorte. Miniaturas e vídeos não pertencem a um game e seguem só o
              filtro de dia; os gráficos por dia mostram todos os dias.
            </span>
          </div>
        )}

        {/* ---------------- Jornada ---------------- */}
        <section className="section" aria-labelledby="sec-jornada">
          <div className="section-head">
            <div>
              <div className="eyebrow">Engajamento</div>
              <h2 id="sec-jornada">Jornada no multiverso</h2>
            </div>
          </div>
          <div className="grid grid-5-7">
            <FunnelCard stages={view.funil} recorte={view.recorte} />
            <ChartCard
              eyebrow="Por dia"
              title={comVideos ? "Cadastros, Miniaturas e vídeos por dia" : "Cadastros e Miniaturas por dia"}
              subtitle={filters.dia ? "O filtro de dia não se aplica a este gráfico" : EVENTO.fusoRotulo}
              height={340}
              table={{
                columns: ["Dia", "Cadastros", "Miniaturas criadas", ...(comVideos ? ["Vídeos com IA"] : [])],
                numeric: comVideos ? [1, 2, 3] : [1, 2],
                rows: view.diario.map((d) => [d.rotulo, d.cadastros, d.miniaturas, ...(comVideos ? [d.videos] : [])]),
              }}
            >
              <LineChartComponent
                denseX={view.diario.length > 8}
                series={[
                  { id: "Cadastros", color: SERIES.violeta, data: view.diario.map((d) => ({ x: d.rotulo, y: d.cadastros })) },
                  { id: "Miniaturas criadas", color: SERIES.verde, data: view.diario.map((d) => ({ x: d.rotulo, y: d.miniaturas })) },
                  ...(comVideos
                    ? [{ id: "Vídeos com IA", color: SERIES.ciano, data: view.diario.map((d) => ({ x: d.rotulo, y: d.videos })) }]
                    : []),
                ]}
              />
            </ChartCard>
          </div>
        </section>

        {/* ---------------- Games ---------------- */}
        <section className="section" aria-labelledby="sec-games">
          <div className="section-head">
            <div>
              <div className="eyebrow">Trilha Games</div>
              <h2 id="sec-games">Os games do estande</h2>
              <p>Cada game com seu placar. Pontos de partida só entram quando a pessoa bate o próprio recorde.</p>
            </div>
          </div>

          <GameCards jogos={view.jogos} />

          <div className="grid grid-2" style={{ marginTop: 16 }}>
            <ChartCard
              eyebrow="Por dia"
              title="Partidas por dia"
              subtitle={filters.dia ? "O filtro de dia não se aplica a este gráfico" : "Por game"}
              height={320}
              table={{
                columns: ["Dia", ...seriesJogos.map((j) => j.nome), "Total"],
                numeric: seriesJogos.map((_, i) => i + 1).concat(seriesJogos.length + 1),
                rows: view.diario.map((d) => [d.rotulo, ...seriesJogos.map((j) => d.partidasPorJogo[j.id] ?? 0), d.partidas]),
              }}
            >
              {seriesJogos.length === 0 ? (
                <div className="empty">Nenhuma partida registrada ainda.</div>
              ) : (
                <LineChartComponent
                  yLabel="Partidas"
                  denseX={view.diario.length > 8}
                  series={seriesJogos.map((j) => ({ id: j.nome, color: j.cor, data: view.diario.map((d) => ({ x: d.rotulo, y: d.partidasPorJogo[j.id] ?? 0 })) }))}
                />
              )}
            </ChartCard>

            <ChartCard
              eyebrow="Fluxo"
              title="Partidas por horário"
              subtitle={filters.dia ? `Dia ${dayLabel(filters.dia)} · ${EVENTO.fusoRotulo}` : `Soma de todos os dias · ${EVENTO.fusoRotulo}`}
              height={320}
              table={{
                columns: ["Hora", ...seriesJogos.map((j) => j.nome), "Total"],
                numeric: seriesJogos.map((_, i) => i + 1).concat(seriesJogos.length + 1),
                rows: view.partidasPorHora.map((h) => [h.hora, ...seriesJogos.map((j) => h.porJogo[j.id] ?? 0), h.total]),
              }}
            >
              {seriesJogos.length === 0 ? (
                <div className="empty">Nenhuma partida registrada ainda.</div>
              ) : (
                <LineChartComponent
                  yLabel="Partidas"
                  series={seriesJogos.map((j) => ({ id: j.nome, color: j.cor, data: view.partidasPorHora.map((h) => ({ x: h.hora, y: h.porJogo[j.id] ?? 0 })) }))}
                />
              )}
            </ChartCard>
          </div>

          <div className="grid grid-7-5" style={{ marginTop: 16 }}>
            <RankingCard ranking={view.ranking} filtradoPorJogo={!!filters.jogoId} />
            <CheckinStatusCard status={view.statusCheckins} modos={view.modos} />
          </div>
        </section>

        {/* ---------------- Miniaturas ---------------- */}
        <section className="section" aria-labelledby="sec-miniatura">
          <div className="section-head">
            <div>
              <div className="eyebrow">Trilha Games Starter</div>
              <h2 id="sec-miniatura">Miniaturas</h2>
              <p>O avatar paper toy que cada participante monta no app e retira impresso no estande.</p>
            </div>
          </div>
          <div className="grid grid-5-7">
            <section className="card" aria-label="Resumo das Miniaturas">
              <div className="mini-hero">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/ccxp/miniatura.png" alt="" />
                <div className="mini-stats">
                  <div className="mini-stat">
                    <b>{formatInt(kpis.miniaturas)}</b>
                    <span>Miniaturas criadas</span>
                  </div>
                  <div className="mini-stat">
                    <b>{formatInt(kpis.miniaturasEntregues)}</b>
                    <span>Retiradas no estande</span>
                  </div>
                  <div className="mini-stat">
                    <b>{kpis.miniaturas ? formatPct((kpis.miniaturasEntregues / kpis.miniaturas) * 100) : "–"}</b>
                    <span>Taxa de retirada</span>
                  </div>
                  <div className="mini-stat">
                    <b>{kpis.participantes ? formatPct((view.funil[1]?.total / kpis.participantes) * 100) : "–"}</b>
                    <span>Dos participantes criaram a sua</span>
                  </div>
                </div>
              </div>
            </section>
            <MiniaturaCard categorias={view.miniaturaCategorias} total={kpis.miniaturas} />
          </div>
        </section>

        {/* ---------------- Meu Multiverso: vídeos com IA ---------------- */}
        <VideoSection v={view.videos} filtroDia={!!filters.dia} />

        {/* ---------------- Público ---------------- */}
        <section className="section" aria-labelledby="sec-publico">
          <div className="section-head">
            <div>
              <div className="eyebrow">Público</div>
              <h2 id="sec-publico">Quem entrou no multiverso</h2>
            </div>
          </div>
          <div className="grid grid-3">
            <ChartCard
              eyebrow="Cadastros"
              title="Cadastros por horário"
              subtitle={filters.dia ? `Dia ${dayLabel(filters.dia)}` : "Soma de todos os dias"}
              height={280}
              table={{ columns: ["Hora", "Cadastros"], numeric: [1], rows: view.cadastrosPorHora.map((h) => [h.hora, h.total]) }}
            >
              <LineChartComponent
                yLabel="Cadastros"
                series={[{ id: "Cadastros", color: SERIES.violeta, data: view.cadastrosPorHora.map((h) => ({ x: h.hora, y: h.total })) }]}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Idade"
              title="Faixa etária"
              subtitle={`Pela data de nascimento · informada por ${formatInt(view.faixasInformadas)} de ${plural(kpis.participantes, "participante")}`}
              table={{ columns: ["Faixa", "Participantes"], numeric: [1], rows: view.faixas.map((f) => [f.rotulo, f.total]) }}
            >
              <RankedBars
                showShare
                emptyText="Ninguém informou a data de nascimento no recorte."
                items={faixasInformadas.length ? view.faixas.map((f, i) => ({ key: f.chave, label: f.rotulo, value: f.total, color: coresFaixa[i] })) : []}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Relacionamento"
              title="Permissões do cadastro"
              subtitle="Base para os contatos do Sebrae depois do evento"
              table={{
                columns: ["Item", "Participantes"],
                numeric: [1],
                rows: [
                  ["Aceitam SMS", optinSms.sim],
                  ["Não aceitam SMS", optinSms.nao],
                  ["SMS sem resposta", optinSms.semResposta],
                  ["Aceitaram o regulamento", regulamento.aceitou],
                ],
              }}
            >
              <div className="split">
                <div className="mini-stat">
                  <b>{totalOptin ? formatPct((optinSms.sim / totalOptin) * 100) : "–"}</b>
                  <span>aceitam receber SMS</span>
                </div>
                <div className="split-bar" role="img" aria-label={`Aceitam SMS: ${optinSms.sim}; não aceitam: ${optinSms.nao}; sem resposta: ${optinSms.semResposta}`}>
                  {totalOptin > 0 && (
                    <>
                      <span style={{ width: `${(optinSms.sim / totalOptin) * 100}%`, background: SERIES.ciano }} />
                      <span style={{ width: `${(optinSms.nao / totalOptin) * 100}%`, background: SERIES.magenta, animationDelay: "120ms" }} />
                      <span style={{ width: `${(optinSms.semResposta / totalOptin) * 100}%`, background: NEUTRO, animationDelay: "240ms" }} />
                    </>
                  )}
                </div>
                <div className="split-legend">
                  <span>
                    <span className="legend-swatch" style={{ background: SERIES.ciano }} /> Sim <strong>{formatInt(optinSms.sim)}</strong>
                  </span>
                  <span>
                    <span className="legend-swatch" style={{ background: SERIES.magenta }} /> Não <strong>{formatInt(optinSms.nao)}</strong>
                  </span>
                  {optinSms.semResposta > 0 && (
                    <span>
                      <span className="legend-swatch" style={{ background: NEUTRO }} /> Sem resposta <strong>{formatInt(optinSms.semResposta)}</strong>
                    </span>
                  )}
                </div>

                <div className="mini-stat" style={{ marginTop: 18 }}>
                  <b>{regulamento.total ? formatPct((regulamento.aceitou / regulamento.total) * 100) : "–"}</b>
                  <span>aceitaram o regulamento da ação ({formatInt(regulamento.aceitou)})</span>
                </div>
              </div>
            </ChartCard>
          </div>
        </section>

        {/* ---------------- Bastidores ---------------- */}
        <section className="section" aria-labelledby="sec-bastidores">
          <div className="section-head">
            <div>
              <div className="eyebrow">Bastidores</div>
              <h2 id="sec-bastidores">Operação do estande</h2>
            </div>
          </div>
          <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginTop: 0 }}>
            <MetricCard
              icon="estacao"
              accent="#8f6bff"
              label="Postos de equipe ativos"
              value={formatInt(operacao.postosAtivos)}
              unit={`/${formatInt(operacao.postosTotal)}`}
              sub="Estações de validação e retirada cadastradas"
            />
            <MetricCard
              icon="alerta"
              accent="#ffc531"
              label="Validações desfeitas"
              value={formatInt(operacao.exclusoes)}
              sub={
                <>
                  <strong>{formatCompact(operacao.pontosRemovidos)}</strong> pontos removidos pela equipe
                </>
              }
            />
            <MetricCard
              icon="usuarios"
              accent="#a9bdf0"
              label="Contas de equipe"
              value={formatInt(dataset.contasEquipeIgnoradas)}
              sub="Promotores, supervisores e totens — fora de todas as métricas"
            />
          </div>
        </section>

        <footer className="footer">
          <span>
            Dados da API do {EVENTO.nome} a partir de {dayLabel(DADOS_DESDE)} (antes disso, testes), atualizados automaticamente a cada{" "}
            {REFRESH_INTERVAL_MS / 1000}s · horários no {EVENTO.fusoRotulo}. Nenhum dado pessoal chega a esta página.
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/ccxp/logo-sebrae.png" alt="Sebrae" />
        </footer>
      </main>

      <FilterOffcanvas isOpen={isFilterOpen} onClose={closeFilters} filters={filters} options={options} onChange={setFilters} />
    </>
  )
}

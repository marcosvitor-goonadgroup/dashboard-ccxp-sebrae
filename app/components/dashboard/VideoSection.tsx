import type { VideosView } from "../../types/dashboard.types"
import { formatInt, formatPct, formatSegundos, plural } from "../../lib/evento"
import { SERIES, STATUS } from "./chartTheme"
import ChartCard from "./ChartCard"
import Icon from "./Icon"
import MetricCard from "./MetricCard"
import RankedBars from "./RankedBars"

const pct = (n: number, d: number) => (d ? formatPct((n / d) * 100) : "–")

/** "4:26" (min:seg) para caber no card; abaixo de 1 min, só os segundos */
function minSeg(segundos: number) {
  const s = Math.round(segundos)
  return s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/**
 * "Meu Multiverso": a pessoa envia uma selfie e responde um quiz no app; a IA gera
 * um vídeo no estilo escolhido, revelado no estande por reconhecimento facial.
 * Fonte: schema "orquestrador" (multiverse_videos + participant_photos).
 */
export default function VideoSection({ v, filtroDia }: { v: VideosView; filtroDia: boolean }) {
  return (
    <section className="section" aria-labelledby="sec-videos">
      <div className="section-head">
        <div>
          <div className="eyebrow">Meu Multiverso · IA</div>
          <h2 id="sec-videos">Vídeos do multiverso</h2>
          <p>Selfie e quiz no app viram um vídeo com IA no estilo escolhido, revelado no estande por reconhecimento facial.</p>
        </div>
      </div>

      {!v.disponivel ? (
        <div className="note">
          <Icon name="alerta" size={18} />
          <span>Os dados dos vídeos não responderam nesta atualização. O restante do painel segue normal; a seção volta sozinha na próxima.</span>
        </div>
      ) : v.total === 0 ? (
        <div className="card">
          <div className="empty">{filtroDia ? "Nenhum vídeo gerado neste dia." : "Nenhum vídeo gerado ainda."}</div>
        </div>
      ) : (
        <>
          <div className="kpi-grid kpi-grid-4" style={{ marginTop: 0 }}>
            <MetricCard
              tone="destaque"
              icon="video"
              label="Vídeos gerados"
              value={formatInt(v.prontos)}
              sub={
                <>
                  <strong>{plural(v.pessoas, "pessoa", "pessoas")}</strong>
                  {v.emProducao > 0 && <> · {formatInt(v.emProducao)} em produção</>}
                </>
              }
            />
            <MetricCard
              icon="estrela"
              accent="#ff2bd6"
              delay={60}
              label="Revelados no estande"
              value={formatInt(v.revelados)}
              sub={
                <>
                  <strong>{pct(v.revelados, v.prontos)}</strong> dos vídeos prontos
                </>
              }
            />
            <MetricCard
              icon="relogio"
              accent="#3dd9ff"
              delay={120}
              label="Tempo médio de geração"
              value={v.tempoMedio != null ? minSeg(v.tempoMedio) : "–"}
              unit={v.tempoMedio != null && v.tempoMedio >= 60 ? "min" : v.tempoMedio != null ? "s" : undefined}
              sub="Do envio da selfie ao vídeo pronto"
            />
            <MetricCard
              icon="rosto"
              accent="#c6f432"
              delay={180}
              label="Selfies com biometria"
              value={pct(v.selfies.biometria, v.selfies.total)}
              sub={
                <>
                  <strong>{formatInt(v.selfies.biometria)}</strong> de {plural(v.selfies.total, "selfie")} autorizaram o reconhecimento facial
                </>
              }
            />
          </div>

          <div className="grid grid-7-5" style={{ marginTop: 16 }}>
            <EstilosCard v={v} />
            <ProducaoCard v={v} />
          </div>

          <div className="grid grid-3" style={{ marginTop: 16 }}>
            {v.respostas.map((r) => (
              <ChartCard
                key={r.chave}
                eyebrow={r.eyebrow}
                title={r.rotulo}
                subtitle={`${plural(r.respondidas, "resposta")} no quiz do vídeo`}
                table={{ columns: ["Resposta", "Vídeos"], numeric: [1], rows: r.opcoes.map((o) => [o.rotulo, o.total]) }}
              >
                <RankedBars
                  showShare
                  color={SERIES.ciano}
                  emptyText="Ninguém respondeu esta pergunta no recorte."
                  items={r.opcoes.map((o) => ({ key: o.chave, label: o.rotulo, value: o.total }))}
                />
              </ChartCard>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function EstilosCard({ v }: { v: VideosView }) {
  const max = Math.max(1, ...v.estilos.map((e) => e.total))
  return (
    <ChartCard
      eyebrow="Estilos"
      title="Estilo escolhido para o vídeo"
      subtitle={`${plural(v.total, "vídeo")} no recorte`}
      table={{ columns: ["Estilo", "Vídeos", "%"], numeric: [1, 2], rows: v.estilos.map((e) => [e.rotulo, e.total, pct(e.total, v.total)]) }}
    >
      <div className="estilos" role="list">
        {v.estilos.map((e, i) => (
          <div
            key={e.chave}
            role="listitem"
            className={`estilo ${e.total === 0 ? "vazio" : ""}`}
            style={{ animationDelay: `${i * 70}ms` }}
            aria-label={`${e.rotulo}: ${formatInt(e.total)} vídeos (${pct(e.total, v.total)})`}
          >
            <div className="estilo-img">
              {e.imagem ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.imagem} alt="" loading="lazy" />
              ) : (
                <Icon name="video" size={34} />
              )}
              {i === 0 && e.total > 0 && <span className="estilo-top">Mais pedido</span>}
            </div>
            <div className="estilo-nome">{e.rotulo}</div>
            <div className="estilo-num">
              <b>{formatInt(e.total)}</b>
              <span>{pct(e.total, v.total)}</span>
            </div>
            <div className="estilo-bar">
              <span style={{ width: `${(e.total / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}

function ProducaoCard({ v }: { v: VideosView }) {
  const linhas = [
    { k: "pronto", cor: STATUS.validado.cor, icone: STATUS.validado.icone, rotulo: "Prontos", total: v.prontos },
    { k: "producao", cor: STATUS.pendente.cor, icone: STATUS.pendente.icone, rotulo: "Em produção", total: v.emProducao },
    { k: "erro", cor: STATUS.recusado.cor, icone: STATUS.recusado.icone, rotulo: "Com erro", total: v.falharam },
  ]
  const naFila = v.fila.filter((f) => f.chave !== "READY" && f.chave !== "FAILED")
  return (
    <ChartCard
      eyebrow="Produção"
      title="Fila de geração"
      subtitle="Situação dos vídeos e tempo médio de cada etapa"
      table={{
        columns: ["Item", "Valor"],
        numeric: [1],
        rows: [
          ...linhas.map((l) => [`Vídeos · ${l.rotulo.toLowerCase()}`, l.total]),
          ["Vídeos refeitos", v.refeitos],
          ...v.etapas.map((e) => [`Tempo médio · ${e.rotulo}`, e.media != null ? formatSegundos(e.media) : "–"]),
        ],
      }}
    >
      <div className="status-list" role="list">
        {linhas.map((l) => (
          <div className="status-row" role="listitem" key={l.k}>
            <span className="ico" style={{ background: l.cor }}>
              <Icon name={l.icone} size={15} strokeWidth={2.6} />
            </span>
            <span>{l.rotulo}</span>
            <strong>
              {formatInt(l.total)}
              <span style={{ color: "var(--muted)", fontWeight: 500, marginLeft: 6 }}>{pct(l.total, v.total)}</span>
            </strong>
          </div>
        ))}
      </div>
      {naFila.length > 0 && <p className="fila-agora">Agora: {naFila.map((f) => `${f.rotulo} ${formatInt(f.total)}`).join(" · ")}</p>}

      <div className="eyebrow" style={{ margin: "22px 0 12px", color: "var(--label)" }}>
        Tempo médio por etapa
      </div>
      <RankedBars
        color={SERIES.violeta}
        format={formatSegundos}
        emptyText="Sem vídeos prontos no recorte."
        items={v.etapas.filter((e) => e.media != null).map((e) => ({ key: e.chave, label: e.rotulo, value: e.media! }))}
      />
      <p className="fila-agora">
        {v.refeitos > 0 ? `${plural(v.refeitos, "vídeo refeito", "vídeos refeitos")} (gerados mais de uma vez)` : "Nenhum vídeo precisou ser refeito"}
      </p>
    </ChartCard>
  )
}

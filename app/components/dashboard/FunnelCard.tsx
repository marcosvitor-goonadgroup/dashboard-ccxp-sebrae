import type { FunnelStage } from "../../types/dashboard.types"
import { formatInt, formatPct } from "../../lib/evento"
import { ordinalSteps } from "./chartTheme"
import ChartCard from "./ChartCard"

/**
 * Etapas da jornada no estande. As etapas não são aninhadas (dá para jogar sem
 * ter criado a Miniatura), por isso cada barra mostra a % sobre o cadastro.
 */
export default function FunnelCard({ stages, recorte }: { stages: FunnelStage[]; recorte: boolean }) {
  const base = stages[0]?.total ?? 0
  // primeira etapa mais clara (maior volume), escurecendo ao avançar
  const cores = ordinalSteps(stages.length).reverse()

  return (
    <ChartCard
      eyebrow="Jornada"
      title="Do cadastro ao vídeo do Multiverso"
      subtitle={recorte ? "Participantes com atividade no recorte selecionado" : "Pessoas que chegaram a cada etapa · % sobre o cadastro"}
      table={{
        columns: ["Etapa", "Participantes", "% do cadastro"],
        numeric: [1, 2],
        rows: stages.map((s) => [s.etapa, s.total, base ? formatPct((s.total / base) * 100, 1) : "–"]),
      }}
    >
      {base === 0 ? (
        <div className="empty">Nenhum participante no recorte selecionado.</div>
      ) : (
        <div role="list" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {stages.map((s, i) => {
            const pct = (s.total / base) * 100
            return (
              <div key={s.etapa} role="listitem" className="funnel-step" title={s.descricao} aria-label={`${s.etapa}: ${formatInt(s.total)} (${formatPct(pct)})`}>
                <div className="hbar-label">
                  {s.etapa}
                  <small>{s.descricao}</small>
                </div>
                <div className="hbar-track">
                  <div
                    className="hbar-fill"
                    style={{ width: `${Math.min(100, pct) * 0.72}%`, height: 24, background: cores[i], animationDelay: `${i * 90}ms` }}
                  />
                  <span className="hbar-value">
                    {formatInt(s.total)}
                    <small>{formatPct(pct)}</small>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </ChartCard>
  )
}

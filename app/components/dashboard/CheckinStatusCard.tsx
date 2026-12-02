import type { CheckinStatus, Contagem } from "../../types/dashboard.types"
import { formatInt, formatPct } from "../../lib/evento"
import { SERIES, STATUS } from "./chartTheme"
import ChartCard from "./ChartCard"
import Icon from "./Icon"
import RankedBars from "./RankedBars"

/** Validação dos check-ins nas estações (status sempre com ícone + rótulo) + onde as partidas foram jogadas */
export default function CheckinStatusCard({ status, modos }: { status: Record<CheckinStatus, number>; modos: Contagem[] }) {
  const total = status.validado + status.pendente + status.recusado
  const ordem: CheckinStatus[] = ["validado", "pendente", "recusado"]

  return (
    <ChartCard
      eyebrow="Operação dos games"
      title="Check-ins e onde se joga"
      subtitle="Validação nas estações do estande e partidas por dispositivo"
      table={{
        columns: ["Item", "Total"],
        numeric: [1],
        rows: [...ordem.map((s) => [`Check-ins ${STATUS[s].rotulo.toLowerCase()}`, status[s]]), ...modos.map((m) => [`Partidas · ${m.rotulo}`, m.total])],
      }}
    >
      <div className="status-list" role="list">
        {ordem.map((s) => (
          <div className="status-row" role="listitem" key={s}>
            <span className="ico" style={{ background: STATUS[s].cor }}>
              <Icon name={STATUS[s].icone} size={15} strokeWidth={2.6} />
            </span>
            <span>{STATUS[s].rotulo}</span>
            <strong>
              {formatInt(status[s])}
              <span style={{ color: "var(--muted)", fontWeight: 500, marginLeft: 6 }}>{total ? formatPct((status[s] / total) * 100) : "–"}</span>
            </strong>
          </div>
        ))}
      </div>

      <div className="eyebrow" style={{ margin: "22px 0 12px", color: "var(--label)" }}>
        Partidas por dispositivo
      </div>
      <RankedBars showShare color={SERIES.violeta} items={modos.map((m) => ({ key: m.chave, label: m.rotulo, value: m.total }))} emptyText="Sem partidas no recorte." />
    </ChartCard>
  )
}

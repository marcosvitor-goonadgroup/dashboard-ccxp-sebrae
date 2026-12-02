import type { CSSProperties, ReactNode } from "react"
import Icon, { type IconName } from "./Icon"

interface MetricCardProps {
  label: string
  value: ReactNode
  /** sufixo pequeno ao lado do valor (ex.: "pts") */
  unit?: string
  sub?: ReactNode
  icon: IconName
  /** "destaque" usa o azul elétrico da marca */
  tone?: "padrao" | "destaque"
  /** cor do traço neon no topo do card */
  accent?: string
  /** atraso da animação de entrada (ms) */
  delay?: number
}

export default function MetricCard({ label, value, unit, sub, icon, tone = "padrao", accent, delay = 0 }: MetricCardProps) {
  const style = { animationDelay: `${delay}ms`, ...(accent ? { "--kpi-accent": accent } : {}) } as CSSProperties
  return (
    <div className={`card kpi ${tone === "destaque" ? "destaque" : ""}`} style={style}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon">
          <Icon name={icon} size={18} />
        </span>
      </div>
      {/* key = valor: a animação dos dígitos roda de novo quando o número muda */}
      <div className="kpi-value" key={String(value)}>
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  )
}

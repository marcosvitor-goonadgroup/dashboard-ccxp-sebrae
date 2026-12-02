import { EVENTO, formatTime } from "../../lib/evento"
import Icon from "./Icon"

interface HeaderProps {
  atualizadoEm: string | null
  atualizando: boolean
  desatualizado: boolean
  filtrosAtivos: number
  onRefresh: () => void
  onOpenFilters: () => void
}

export default function Header({ atualizadoEm, atualizando, desatualizado, filtrosAtivos, onRefresh, onOpenFilters }: HeaderProps) {
  return (
    <header className="header">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-sebrae" src="/ccxp/logo-sebrae.png" alt="Sebrae" />
      <span className="divider" aria-hidden />

      <div className="header-title">
        <strong>{EVENTO.nome}</strong>
        <span>Painel de resultados · {EVENTO.festival}</span>
      </div>

      <div className="header-actions">
        <span className="live" aria-live="polite">
          <span className={`live-dot ${desatualizado ? "stale" : ""}`} />
          <span className="live-text">
            {desatualizado ? "Sem conexão · " : "Ao vivo · "}
            {atualizadoEm ? `atualizado às ${formatTime(atualizadoEm)}` : "carregando"}
          </span>
        </span>
        <button type="button" className="icon-btn" onClick={onRefresh} disabled={atualizando} aria-label="Atualizar dados" title="Atualizar dados">
          <Icon name="atualizar" size={18} className={atualizando ? "spin" : undefined} />
        </button>
        <button type="button" className="btn" onClick={onOpenFilters}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="filtro" size={17} />
            Filtros
            {filtrosAtivos > 0 && <span className="badge">{filtrosAtivos}</span>}
          </span>
        </button>
      </div>
    </header>
  )
}

"use client"

import { useEffect, useRef } from "react"
import type { DashboardFilters, FilterOptions } from "../../types/dashboard.types"
import { EVENTO } from "../../lib/evento"
import { EMPTY_FILTERS, hasAnyFilter } from "../../utils/dashboard.utils"
import Icon from "./Icon"

interface FilterOffcanvasProps {
  isOpen: boolean
  onClose: () => void
  filters: DashboardFilters
  options: FilterOptions
  onChange: (f: DashboardFilters) => void
}

export default function FilterOffcanvas({ isOpen, onClose, filters, options, onChange }: FilterOffcanvasProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [isOpen, onClose])

  const set = (patch: Partial<DashboardFilters>) => onChange({ ...filters, ...patch })

  return (
    <>
      {isOpen && <div className="drawer-overlay" onClick={onClose} aria-hidden />}
      <aside
        className={`drawer ${isOpen ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Filtros do painel"
        aria-hidden={!isOpen}
        inert={!isOpen ? true : undefined}
      >
        <div className="drawer-head">
          <div>
            <div className="eyebrow">Filtros globais</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>Recortar o painel</h3>
          </div>
          <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Fechar filtros">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="field">
            <label htmlFor="f-dia">Dia</label>
            <select id="f-dia" value={filters.dia} onChange={(e) => set({ dia: e.target.value })}>
              <option value="">Todos os dias</option>
              {options.dias.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.rotulo}
                </option>
              ))}
            </select>
            <p>Usa o {EVENTO.fusoRotulo}.</p>
          </div>

          <div className="field">
            <label htmlFor="f-jogo">Game</label>
            <select id="f-jogo" value={filters.jogoId ?? ""} onChange={(e) => set({ jogoId: e.target.value ? Number(e.target.value) : undefined })}>
              <option value="">Todos os games</option>
              {options.jogos.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nome}
                </option>
              ))}
            </select>
            <p>Partidas, check-ins, pontos e placar só desse game.</p>
          </div>

          <div className="note">
            <Icon name="info" size={18} />
            <span>
              Com filtro ativo, os números de público consideram só quem teve atividade no recorte. Miniaturas não pertencem a um game e seguem apenas o
              filtro de dia.
            </span>
          </div>
        </div>

        <div className="drawer-foot">
          <button type="button" className="btn ghost" onClick={() => onChange(EMPTY_FILTERS)} disabled={!hasAnyFilter(filters)}>
            <span>Limpar</span>
          </button>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={onClose}>
            <span>Ver resultados</span>
          </button>
        </div>
      </aside>
    </>
  )
}

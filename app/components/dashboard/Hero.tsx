"use client"

import { useEffect, useState } from "react"
import type { Evento } from "../../types/dashboard.types"
import { EVENTO, formatShortDate } from "../../lib/evento"

/** KVs do evento — alternam com fade + ken burns */
const KVS = [
  { src: "/ccxp/kv-1.webp", alt: "" },
  { src: "/ccxp/kv-2.webp", alt: "" },
]

const TROCA_MS = 9000

export default function Hero({ evento }: { evento: Evento | null }) {
  const [ativo, setAtivo] = useState(0)

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => setAtivo((i) => (i + 1) % KVS.length), TROCA_MS)
    return () => window.clearInterval(id)
  }, [])

  const periodo = evento?.inicio && evento?.fim ? `${formatShortDate(evento.inicio)} a ${formatShortDate(evento.fim)}` : null

  return (
    <section className="hero" aria-label={`${EVENTO.nome} · ${EVENTO.cliente} na ${EVENTO.festival}`}>
      <div className="hero-kv" aria-hidden>
        {KVS.map((kv, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={kv.src} src={kv.src} alt={kv.alt} className={i === ativo ? "on" : undefined} fetchPriority={i === 0 ? "high" : "low"} />
        ))}
      </div>
      <span className="scan" aria-hidden />

      <div className="hero-content">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ccxp" src="/ccxp/ccxp26.webp" alt="CCXP 26" />
        <h1>
          <span className="glitch" data-text="Multiverso">
            Multiverso
          </span>
          <span className="sub">do Empreendedorismo</span>
        </h1>
        <p className="tagline">Seu negócio em outra dimensão. Acompanhe ao vivo os games, as Miniaturas e o público do estande do Sebrae.</p>
        <div className="hero-chips">
          <span className="hero-chip">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span className="dot" />
              {evento?.status ?? "Painel ao vivo"}
            </span>
          </span>
          {periodo && (
            <span className="hero-chip">
              <span>{periodo}</span>
            </span>
          )}
          <span className="hero-chip">
            <span>{EVENTO.local}</span>
          </span>
        </div>
      </div>

      <div className="hero-dots">
        {KVS.map((kv, i) => (
          <button key={kv.src} type="button" aria-label={`Mostrar arte ${i + 1}`} aria-pressed={i === ativo} onClick={() => setAtivo(i)} />
        ))}
      </div>
    </section>
  )
}

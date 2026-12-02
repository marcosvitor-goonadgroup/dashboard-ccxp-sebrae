"use client"

import { useEffect, useRef, useState } from "react"
import { ResponsiveLine } from "@nivo/line"
import { nivoTheme } from "./chartTheme"

/** Espaço mínimo por rótulo do eixo X (px) — evita rótulos sobrepostos em telas estreitas */
const MIN_PX_POR_ROTULO = 64

export interface LineSeries {
  id: string
  color: string
  data: { x: string; y: number }[]
}

interface LineChartComponentProps {
  series: LineSeries[]
  /** Rótulo do eixo Y */
  yLabel?: string
  /** Rotaciona os rótulos do eixo X quando há muitos pontos */
  denseX?: boolean
}

/**
 * Gráfico de linhas com crosshair + tooltip por coluna (todas as séries).
 * Legenda HTML acima do gráfico quando há 2+ séries.
 */
export default function LineChartComponent({ series, yLabel = "Quantidade", denseX = false }: LineChartComponentProps) {
  const pontos = series[0]?.data.length ?? 0
  const boxRef = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(0)

  useEffect(() => {
    const el = boxRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([entry]) => setLargura(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
    // o container só existe quando há pontos; reobserva quando ele aparece
  }, [pontos > 0])

  if (pontos === 0) return <div className="empty">Sem dados para o recorte selecionado.</div>

  const maxY = Math.max(1, ...series.flatMap((s) => s.data.map((d) => d.y)))
  // rótulos rotacionados ocupam menos espaço horizontal
  const pxPorRotulo = denseX ? MIN_PX_POR_ROTULO * 0.6 : MIN_PX_POR_ROTULO
  const cabem = largura > 0 ? Math.max(2, Math.floor((largura - 82) / pxPorRotulo)) : 12
  const tickStep = Math.max(1, Math.ceil(pontos / cabem))

  return (
    <div ref={boxRef} style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {series.length > 1 && (
        <div className="legend" role="list">
          {series.map((s) => (
            <span className="legend-item" role="listitem" key={s.id}>
              <span className="legend-line" style={{ background: s.color }} />
              {s.id}
            </span>
          ))}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0 }}>
        <ResponsiveLine
          data={series}
          theme={nivoTheme}
          colors={series.map((s) => s.color)}
          margin={{ top: 12, right: 34, bottom: denseX ? 52 : 36, left: 48 }}
          xScale={{ type: "point" }}
          yScale={{ type: "linear", min: 0, max: maxY < 5 ? 5 : "auto", stacked: false }}
          curve="monotoneX"
          axisTop={null}
          axisRight={null}
          axisBottom={{
            tickSize: 0,
            tickPadding: 10,
            tickRotation: denseX ? -40 : 0,
            tickValues: series[0].data.filter((_, i) => i % tickStep === 0).map((d) => d.x),
          }}
          axisLeft={{
            tickSize: 0,
            tickPadding: 8,
            tickValues: 5,
            format: (v: number) => (Number.isInteger(v) ? v.toLocaleString("pt-BR") : ""),
            legend: yLabel,
            legendOffset: -40,
            legendPosition: "middle",
          }}
          enableGridX={false}
          gridYValues={5}
          lineWidth={2}
          pointSize={pontos > 24 ? 0 : 8}
          pointColor={{ from: "color" }}
          pointBorderWidth={2}
          pointBorderColor="#0b1650"
          enableArea={series.length === 1}
          areaOpacity={0.12}
          enableSlices="x"
          sliceTooltip={({ slice }) => (
            <div className="tooltip">
              <div className="tooltip-title">{String(slice.points[0]?.data.xFormatted ?? "")}</div>
              {slice.points.map((p) => (
                <div className="tooltip-row" key={p.id}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span className="legend-line" style={{ background: p.serieColor }} />
                    {p.serieId}
                  </span>
                  <strong>{Number(p.data.y).toLocaleString("pt-BR")}</strong>
                </div>
              ))}
            </div>
          )}
          legends={[]}
          role="img"
        />
      </div>
    </div>
  )
}

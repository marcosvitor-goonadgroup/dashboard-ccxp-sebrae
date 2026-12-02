"use client"

import { useState } from "react"
import type { CategoriaMiniatura } from "../../types/dashboard.types"
import ChartCard from "./ChartCard"
import RankedBars from "./RankedBars"
import { NEUTRO, SERIES } from "./chartTheme"

/** Estilos mais escolhidos no editor da Miniatura, uma categoria por vez */
export default function MiniaturaCard({ categorias, total }: { categorias: CategoriaMiniatura[]; total: number }) {
  const [ativa, setAtiva] = useState(categorias[0]?.chave ?? "")
  const cat = categorias.find((c) => c.chave === ativa) ?? categorias[0]

  return (
    <ChartCard
      eyebrow="Editor da Miniatura"
      title="Estilos mais escolhidos"
      subtitle={`Entre ${total} ${total === 1 ? "Miniatura criada" : "Miniaturas criadas"}${cat?.chave === "extras" ? " · uma Miniatura pode ter vários extras" : ""}`}
      table={
        cat && {
          columns: [cat.rotulo, "Miniaturas"],
          numeric: [1],
          rows: cat.opcoes.map((o) => [o.rotulo, o.total]),
        }
      }
    >
      <div className="seg" role="group" aria-label="Categoria">
        {categorias.map((c) => (
          <button key={c.chave} type="button" aria-pressed={c.chave === cat?.chave} onClick={() => setAtiva(c.chave)}>
            {c.rotulo}
          </button>
        ))}
      </div>
      {cat && (
        <RankedBars
          key={cat.chave}
          showShare={cat.chave !== "extras"}
          items={cat.opcoes.slice(0, 8).map((o) => ({
            key: o.chave,
            label: o.rotulo,
            value: o.total,
            color: o.chave === "none" ? NEUTRO : SERIES.ciano,
          }))}
          emptyText="Nenhuma Miniatura no recorte selecionado."
        />
      )}
    </ChartCard>
  )
}

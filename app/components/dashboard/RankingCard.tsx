import type { LinhaRanking } from "../../types/dashboard.types"
import { formatDateTime, formatDuracao, formatInt, modoPartidaLabel, plural } from "../../lib/evento"
import ChartCard from "./ChartCard"

/**
 * Top 10 pontuações — a melhor de cada pessoa em cada game.
 * Sem identificação: o painel não recebe nomes de participantes.
 */
export default function RankingCard({ ranking, filtradoPorJogo }: { ranking: LinhaRanking[]; filtradoPorJogo: boolean }) {
  return (
    <ChartCard
      eyebrow="Placar"
      title="Top 10 pontuações"
      subtitle="Melhor partida de cada pessoa em cada game · participantes não são identificados"
      table={{
        columns: ["#", "Game", "Pontuação", "Duração", "Onde", "Partidas da pessoa", "Quando"],
        numeric: [0, 2, 5],
        rows: ranking.map((r) => [
          r.posicao,
          r.jogo?.nome ?? "–",
          r.score,
          r.duracaoMs != null ? formatDuracao(r.duracaoMs) : "–",
          modoPartidaLabel(r.modo),
          r.tentativas,
          formatDateTime(r.em),
        ]),
      }}
    >
      {ranking.length === 0 ? (
        <div className="empty">Nenhuma partida no recorte selecionado.</div>
      ) : (
        <ol className="rank-list">
          {ranking.map((r, i) => (
            <li
              key={`${r.posicao}-${r.em}`}
              className={`rank-row ${r.posicao <= 3 ? `top p${r.posicao}` : ""}`}
              style={{ animationDelay: `${i * 45}ms` }}
              title={`${r.posicao}º · ${r.jogo?.nome ?? ""} · ${formatInt(r.score)} pontos`}
            >
              <span className="rank-pos">
                <span>{r.posicao}</span>
              </span>
              <div className="rank-info">
                <strong>
                  {!filtradoPorJogo && r.jogo && <span className="legend-swatch" style={{ background: r.jogo.cor }} aria-hidden />}
                  {r.jogo?.nome ?? "Game"}
                </strong>
                <small>
                  {r.duracaoMs != null ? `${formatDuracao(r.duracaoMs)} · ` : ""}
                  {modoPartidaLabel(r.modo)} · {plural(r.tentativas, "partida")} · {formatDateTime(r.em)}
                </small>
              </div>
              <div className="rank-score">
                {formatInt(r.score)}
                <small>pontos</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  )
}

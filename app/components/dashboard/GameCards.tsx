import type { CSSProperties } from "react"
import type { ResumoJogo } from "../../types/dashboard.types"
import { formatCompact, formatDuracao, formatInt } from "../../lib/evento"

/** Um card por game, com o logo oficial e a cor fixa do game */
export default function GameCards({ jogos }: { jogos: ResumoJogo[] }) {
  if (jogos.length === 0) return <div className="card empty">Nenhum game no recorte selecionado.</div>

  return (
    <div className="game-grid">
      {jogos.map((r, i) => {
        const semPartidas = r.partidas === 0
        return (
          <article
            key={r.jogo.id}
            className="card game-card"
            style={{ "--cor": r.jogo.cor, animationDelay: `${i * 80}ms` } as CSSProperties}
            aria-label={r.jogo.nome}
          >
            <div className="game-top">
              {r.jogo.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.jogo.logo} alt={r.jogo.nome} />
              ) : (
                <span className="game-name">{r.jogo.nome}</span>
              )}
              <span className="game-stripe" aria-hidden />
            </div>

            <dl className="game-stats">
              <div>
                <dt>Partidas</dt>
                <dd>{formatInt(r.partidas)}</dd>
              </div>
              <div>
                <dt>Jogadores</dt>
                <dd>{formatInt(r.jogadores)}</dd>
              </div>
              <div>
                <dt>Recorde</dt>
                <dd>{r.recorde != null ? formatCompact(r.recorde) : "–"}</dd>
              </div>
              <div>
                <dt>Pontuação média</dt>
                <dd>{r.scoreMedio != null ? formatCompact(r.scoreMedio) : "–"}</dd>
              </div>
              <div>
                <dt>Check-ins validados</dt>
                <dd>
                  {formatInt(r.checkinsValidados)}
                  {r.checkinsPendentes > 0 && <small>+{formatInt(r.checkinsPendentes)} pend.</small>}
                </dd>
              </div>
              <div>
                <dt>Duração média</dt>
                <dd>{r.duracaoMediaMs != null ? formatDuracao(r.duracaoMediaMs) : "–"}</dd>
              </div>
            </dl>

            <div className="game-foot">
              <span className="game-tag">{formatInt(r.jogo.pontos)} pts por check-in</span>
              {semPartidas
                ? r.jogo.chave === "starter"
                  ? "Etapa da Miniatura: sem partidas no app"
                  : "Ainda sem partidas registradas"
                : `${formatCompact(r.pontos)} pontos distribuídos`}
              <span className="sr-only"> · nome interno da ativação: {r.jogo.nomeInterno}</span>
            </div>
          </article>
        )
      })}
    </div>
  )
}

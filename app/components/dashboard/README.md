# Componentes do painel

| Componente | O que mostra |
|---|---|
| `Background` | Fundo animado: estrelas, grade em perspectiva, orbes e partículas |
| `Header` | Barra fixa com logo Sebrae, status ao vivo, atualizar e filtros |
| `Hero` | KVs do evento alternando (fade + ken burns) e título com glitch |
| `MetricCard` | KPI com traço neon (`accent`) e animação dos dígitos ao mudar |
| `ChartCard` | Moldura de gráfico com botão **Tabela** (valores exatos) |
| `LineChartComponent` | Linhas Nivo com crosshair + tooltip; rótulos do eixo X se espaçam pela largura |
| `RankedBars` | Barras horizontais em HTML |
| `FunnelCard` | Etapas da jornada (% sobre o cadastro) |
| `GameCards` | Um card por game, com logo oficial e cor fixa |
| `RankingCard` | Top 10 pontuações, sem identificar participantes |
| `CheckinStatusCard` | Status dos check-ins (ícone + rótulo) e partidas por dispositivo |
| `MiniaturaCard` | Estilos mais escolhidos no editor da Miniatura, por categoria |
| `FilterOffcanvas` | Drawer de filtros (Dia, Game) |

Cores: `chartTheme.ts` (paleta validada no fundo escuro) e `GAMES` em `lib/evento.ts`.

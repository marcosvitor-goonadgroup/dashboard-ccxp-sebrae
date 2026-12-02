// Tema compartilhado dos gráficos Nivo + paleta de dados.
// Paleta categórica validada (dataviz/validate_palette.js --mode dark --surface #0b1650):
// faixa de luminosidade, croma, separação para daltonismo (ΔE ≥ 8) e contraste ≥ 3:1.
// A cor de cada game é fixa e vem de GAMES (lib/evento.ts) — segue a entidade, nunca a posição.

export const SERIES = {
  ciano: "#10aade",
  magenta: "#e0409f",
  verde: "#7aa812",
  violeta: "#8f6bff",
}

/** Rampa ordinal de um único matiz. No fundo escuro, mais intensidade = mais claro. */
export const ORDINAL = ["#1f7fbf", "#2ea3dc", "#5fc8ef", "#a6e6ff"]

/** n passos da rampa, do mais escuro (início) ao mais claro (fim) */
export function ordinalSteps(n: number): string[] {
  if (n <= 0) return []
  if (n === 1) return [ORDINAL[2]]
  return Array.from({ length: n }, (_, i) => ORDINAL[Math.round((i * (ORDINAL.length - 1)) / (n - 1))])
}

/** Status reservados — sempre acompanhados de ícone + rótulo */
export const STATUS = {
  validado: { cor: "#9bd22a", rotulo: "Validados", icone: "check" as const },
  pendente: { cor: "#ffc531", rotulo: "Pendentes", icone: "ampulheta" as const },
  recusado: { cor: "#ff4d6a", rotulo: "Recusados", icone: "x" as const },
}

/** Cor neutra para "sem resposta" / "não informado" */
export const NEUTRO = "#4a5a96"

export const nivoTheme = {
  background: "transparent",
  text: {
    fontFamily: "var(--font-lexend), Lexend, system-ui, sans-serif",
    fontSize: 12,
    fill: "#a9bdf0",
  },
  axis: {
    domain: { line: { stroke: "transparent", strokeWidth: 0 } },
    ticks: {
      line: { stroke: "transparent", strokeWidth: 0 },
      text: { fill: "#a9bdf0", fontSize: 11, fontWeight: 500 },
    },
    legend: { text: { fill: "#9fc3ff", fontSize: 12, fontWeight: 600 } },
  },
  grid: { line: { stroke: "rgba(159, 195, 255, 0.12)", strokeWidth: 1 } },
  crosshair: { line: { stroke: "#3dd9ff", strokeWidth: 1, strokeOpacity: 0.6, strokeDasharray: "0" } },
  tooltip: { container: { background: "transparent", boxShadow: "none", padding: 0 } },
}

// Fundo animado: estrelas, grade do KV correndo em perspectiva, orbes e partículas subindo.
// Posições das partículas são fixas (sem Math.random) para não divergir entre servidor e cliente.

const PARTICULAS = [
  { left: 4, dur: 14, delay: 0, tipo: "" },
  { left: 11, dur: 18, delay: -6, tipo: "m" },
  { left: 19, dur: 12, delay: -3, tipo: "" },
  { left: 27, dur: 20, delay: -11, tipo: "l" },
  { left: 36, dur: 16, delay: -8, tipo: "" },
  { left: 44, dur: 22, delay: -2, tipo: "m" },
  { left: 53, dur: 13, delay: -9, tipo: "" },
  { left: 61, dur: 19, delay: -14, tipo: "" },
  { left: 69, dur: 15, delay: -5, tipo: "l" },
  { left: 77, dur: 21, delay: -12, tipo: "m" },
  { left: 85, dur: 17, delay: -1, tipo: "" },
  { left: 93, dur: 14, delay: -7, tipo: "" },
]

export default function Background() {
  return (
    <div className="app-bg" aria-hidden>
      <span className="stars" />
      <span className="stars-2" />
      <span className="orb o1" />
      <span className="orb o2" />
      <span className="orb o3" />
      <span className="floor" />
      {PARTICULAS.map((p, i) => (
        <span
          key={i}
          className={`particle ${p.tipo}`}
          style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}
        />
      ))}
    </div>
  )
}

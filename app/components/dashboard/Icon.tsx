// Ícones de traço simples (24×24).

export type IconName =
  | "usuarios"
  | "alvo"
  | "estrela"
  | "premio"
  | "berloque"
  | "ticket"
  | "atualizar"
  | "filtro"
  | "relogio"
  | "check"
  | "alerta"
  | "x"
  | "tabela"
  | "grafico"
  | "info"
  | "ampulheta"
  | "trofeu"
  | "controle"
  | "raio"
  | "miniatura"
  | "estacao"
  | "video"
  | "rosto"

const PATHS: Record<IconName, React.ReactNode> = {
  video: (
    <>
      <rect x="3" y="6" width="12.5" height="12" rx="2.5" />
      <path d="m15.5 10.5 5-3v9l-5-3z" />
    </>
  ),
  rosto: (
    <>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M9 10v1M15 10v1M9.5 15.5c1.4 1 3.6 1 5 0" />
    </>
  ),
  controle: (
    <>
      <path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 4a2.6 2.6 0 0 1-4.5 1.2L14.8 16H9.2l-1.8 2.2a2.6 2.6 0 0 1-4.5-1.2l-.8-4A5 5 0 0 1 7 7z" />
      <path d="M7.5 10.5v3M6 12h3" />
      <circle cx="16" cy="11" r=".6" fill="currentColor" />
      <circle cx="17.6" cy="13" r=".6" fill="currentColor" />
    </>
  ),
  raio: <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z" />,
  miniatura: (
    <>
      <rect x="7" y="2.5" width="10" height="8" rx="2.5" />
      <path d="M10 6.5h.01M14 6.5h.01" />
      <path d="M8 21.5v-5.5a4 4 0 0 1 8 0v5.5M6 14l2 1.5M18 14l-2 1.5" />
    </>
  ),
  estacao: (
    <>
      <rect x="5" y="3" width="14" height="10" rx="2" />
      <path d="M9 13v4M15 13v4M6.5 21h11M9 17h6M9.5 8l1.5 1.5L14.5 6" />
    </>
  ),
  usuarios: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.7 2.7 2.4 3 5.2" />
    </>
  ),
  alvo: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </>
  ),
  estrela: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  premio: (
    <>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v8h14v-8M12 8v12" />
      <path d="M12 8C10.5 4.5 7 4 7 6.2 7 8 12 8 12 8s5 0 5-1.8C17 4 13.5 4.5 12 8z" />
    </>
  ),
  berloque: (
    <>
      <path d="M12 2.5v3" />
      <circle cx="12" cy="7" r="1.6" />
      <path d="m12 9 6 3.5v5L12 21l-6-3.5v-5z" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 8.5V6.8C3 6.4 3.4 6 3.8 6h16.4c.4 0 .8.4.8.8v1.7a2.5 2.5 0 0 0 0 5v1.7c0 .4-.4.8-.8.8H3.8c-.4 0-.8-.4-.8-.8v-1.7a2.5 2.5 0 0 0 0-5z" />
      <path d="M14.5 6v12" strokeDasharray="2 2" />
    </>
  ),
  atualizar: (
    <>
      <path d="M20 11a8 8 0 0 0-14.3-4.8L4 8" />
      <path d="M4 3.5V8h4.5M4 13a8 8 0 0 0 14.3 4.8L20 16" />
      <path d="M20 20.5V16h-4.5" />
    </>
  ),
  filtro: <path d="M3.5 5h17l-6.5 7.8V19l-4 1.5v-7.7z" />,
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alerta: (
    <>
      <path d="M12 3.5 2.8 19.5h18.4z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  tabela: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M3.5 14.5h17M10 9.5v10" />
    </>
  ),
  grafico: (
    <>
      <path d="M4 19.5h16" />
      <path d="M7 16v-4M12 16V7M17 16v-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.3" />
    </>
  ),
  trofeu: (
    <>
      <path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z" />
      <path d="M7.5 6H4.5c0 3 1.2 4.5 3.3 4.8M16.5 6h3c0 3-1.2 4.5-3.3 4.8" />
      <path d="M12 13.5V17M8.5 20.5h7M9.5 20.5c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5" />
    </>
  ),
  ampulheta: (
    <>
      <path d="M6.5 3.5h11M6.5 20.5h11" />
      <path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5" />
    </>
  ),
}

export default function Icon({
  name,
  size = 20,
  strokeWidth = 2,
  className,
  title,
}: {
  name: IconName
  size?: number
  strokeWidth?: number
  className?: string
  title?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      {PATHS[name]}
    </svg>
  )
}

import type React from "react"
import type { Metadata, Viewport } from "next"
import { Lexend } from "next/font/google"
import "./globals.css"

// Mesma fonte do app multiversoempreendedorismo.com.br
const lexend = Lexend({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-lexend",
})

export const metadata: Metadata = {
  title: "Multiverso do Empreendedorismo · Dashboard",
  description: "Painel de resultados do Multiverso do Empreendedorismo · Sebrae na CCXP 26",
  icons: { icon: "/ccxp/favicon.svg" },
}

export const viewport: Viewport = {
  themeColor: "#050B30",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={lexend.variable}>
      <body>{children}</body>
    </html>
  )
}

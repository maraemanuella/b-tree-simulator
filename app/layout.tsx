import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Suspense } from "react"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"

export const metadata: Metadata = {
  title: "Simulador de Árvore B — Cormen (CLRS)",
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/b-tree-icon.svg` },
  description: "Simulador didático de Árvore B baseado em Cormen: inserção, divisão, busca, remoção, animações e modo de apresentação."
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Carregando...</div>}>{children}</Suspense>
        <Toaster />
      </body>
    </html>
  )
}

import type { Metadata } from "next"
import { Geist } from "next/font/google"
import "./globals.css"
import { AppShell } from "@/components/app-shell"
import { AppProvider } from "@/lib/store"
import { UiProvider } from "@/components/ui-provider"
import { WaterVisitNotifications } from "@/components/water-visit-log"

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" })

export const metadata: Metadata = {
  title: "TERMA · Thermal Exposure & Renal Monitoring Assistant",
  description: "One heat-exposure plan for every worker. IoT monitoring, HSE approval, and clinic follow-up.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body className="antialiased">
        <UiProvider><AppProvider>
          <AppShell>{children}</AppShell><WaterVisitNotifications />
        </AppProvider></UiProvider>
      </body>
    </html>
  )
}

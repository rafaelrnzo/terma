"use client"

import { ArrowClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowClockwise"
import { CloudSunIcon } from "@phosphor-icons/react/dist/csr/CloudSun"
import { Button } from "@/components/ui/button"
import { BMKG_SITE } from "@/lib/bmkg"
import { useApp } from "@/lib/store"

export function WeatherConnection() {
  const { state, refreshWeather } = useApp()
  const weather = state.weather
  const loading = !weather || weather.status === "loading"
  return <section className="summon-panel mb-6 flex flex-wrap items-center gap-4 p-5" aria-label="BMKG data connection"><CloudSunIcon size={27} className="shrink-0 text-primary" /><div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">BMKG · {weather?.data?.location ?? BMKG_SITE.label}</h2><span role="status" className="text-xs text-muted-foreground">{loading ? "Updating forecast…" : weather.status === "ready" ? "Connected" : "Update delayed"}</span></div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{weather?.data ? `${weather.data.records.length} ${weather.data.records.length === 1 ? "period" : "periods"} · updated ${new Date(weather.data.fetchedAt).toLocaleString("en-GB")} · 3-hour periods` : "Source: BMKG."}</p>{weather?.status === "error" && <p role="alert" className="mt-2 text-sm text-destructive">{weather.error}{weather.data ? " The latest BMKG data is still available." : " No data to display yet."}</p>}</div><Button variant="outline" size="sm" disabled={loading} onClick={() => void refreshWeather()}><ArrowClockwiseIcon />Refresh weather</Button><a href="https://data.bmkg.go.id/prakiraan-cuaca/" target="_blank" rel="noreferrer" className="text-xs text-primary underline underline-offset-4">Source: BMKG</a></section>
}

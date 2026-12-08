"use client"

import { useState } from "react"
import { CloudSunIcon } from "@phosphor-icons/react/dist/csr/CloudSun"
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin"
import { ThermometerIcon } from "@phosphor-icons/react/dist/csr/Thermometer"
import { DropIcon } from "@phosphor-icons/react/dist/csr/Drop"
import { PageHeader } from "@/components/app-shell"
import { ZoneMap } from "@/components/zone-map"
import { StationPlacementPanel } from "@/components/station-placement-panel"
import { WeatherConnection } from "@/components/weather-connection"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BMKG_MAP_CENTER, forecastPeriodLabel } from "@/lib/bmkg"
import { hariIni, ZONA } from "@/lib/config"
import { forecastAtPeriod, forecastHours } from "@/lib/forecast"
import { currentShift } from "@/lib/management-state"
import { jam } from "@/lib/rules"
import { useApp } from "@/lib/store"
import { scopedWorkspace } from "@/lib/workspace"

export default function ForecastingPage() {
  const { state, user } = useApp()
  const [requestedDate, setDate] = useState<string | null>(null)
  const [requestedHour, setHour] = useState(9)
  const [zoneCode, setZone] = useState(ZONA[0].kode)
  const [picked, pick] = useState<{ lat: number; lng: number } | null>(null)
  if (!user) return null
  const shift = currentShift(state)
  const records = state.weather?.data?.records ?? []
  const date = requestedDate ?? (records.some(record => record.tanggal === state.tanggal) ? state.tanggal : records[0]?.tanggal ?? hariIni())
  const hours = records.some(record => record.tanggal === date) ? forecastHours(records, date) : []
  const hour = hours.includes(requestedHour) ? requestedHour : hours[0] ?? 0
  const forecast = forecastAtPeriod(records, date, hour)
  const selected = ZONA.find(zone => zone.kode === zoneCode) ?? ZONA[0]
  const scoped = scopedWorkspace(state, user)
  const accessible = shift && (user.role !== "MANDOR" || scoped.pekerja.length > 0)
  const workerCount = accessible ? scoped.penugasan.filter(assignment => assignment.zonaKode === selected.kode).length : 0
  const periods = hours.map(start => ({ start, forecast: forecastAtPeriod(records, date, start) }))
  const available = periods.flatMap(period => period.forecast ? [period.forecast] : [])
  const peak = available.toSorted((a, b) => b.suhu - a.suhu)[0]
  const low = available.toSorted((a, b) => a.suhu - b.suhu)[0]
  const fmt = (value: number) => value.toLocaleString("en-GB", { maximumFractionDigits: 1 })
  return <>
    <PageHeader title="Weather forecast" summary="BMKG weather by location and period." />

    <WeatherConnection />
    <section className="summon-panel forecast-workspace" aria-label="Weather forecast on the map">
      <div className="forecast-filters"><div><Label htmlFor="forecast-date">Forecast date</Label><Input id="forecast-date" type="date" value={date} onChange={event => { if (event.target.value) setDate(event.target.value) }} /></div><div><p className="mb-2 text-sm font-medium" id="forecast-period-label">Period start</p><div className="forecast-periods" role="group" aria-labelledby="forecast-period-label">{!hours.length && <p className="text-sm text-muted-foreground">No BMKG periods for this date.</p>}{hours.map(start => <Button key={start} variant="ghost" aria-pressed={hour === start} onClick={() => setHour(start)}>{jam(start)}</Button>)}</div></div></div>
      <div className="forecast-map-grid"><ZoneMap center={state.weather?.data ? [state.weather.data.longitude, state.weather.data.latitude] : BMKG_MAP_CENTER} title="Location forecast map" onPick={(lat, lng) => pick({ lat, lng })} picked={picked} zones={ZONA.map(zone => ({ ...zone, value: forecast ? `${fmt(forecast.suhu)} °C · RH ${fmt(forecast.kelembapan)}%` : "Forecast not available yet" }))} selected={selected.kode} onZone={setZone} caption="Click the map to place a Station. The BMKG forecast applies to this location." />
        <aside className="forecast-readout" aria-live="polite"><p className="eyebrow"><MapPinIcon size={14} />SELECTED ZONE</p><h2>{selected.nama}</h2><p className="text-sm text-muted-foreground">{workerCount} workers in your scope on the open shift</p><div className="forecast-temperature"><ThermometerIcon size={23} /><strong>{forecast ? `${fmt(forecast.suhu)}°` : "—"}</strong><span>Air temperature</span></div><p className="flex items-center gap-2 text-sm"><DropIcon size={18} />Humidity {forecast ? `${fmt(forecast.kelembapan)}%` : "not available yet"}</p>{forecast ? <><p className="forecast-source"><strong>BMKG · {forecast.kondisi ?? "Location forecast"}</strong>{forecastPeriodLabel(forecast)} · {forecast.intervalJam}h<br />{forecast.lokasi}<br />Issued {new Date(forecast.waktuProduksi).toLocaleString("en-GB")}</p><p className="text-sm text-muted-foreground">This is air temperature, not WBGT. Measure WBGT in the zone before HSE sets work limits.</p></> : <div className="forecast-source"><strong>No forecast yet</strong><p>No forecast for this date yet.</p></div>}</aside></div>
    </section>
    <StationPlacementPanel picked={picked} />
    <section className="summon-panel mt-6" aria-labelledby="forecast-timeline"><div className="panel-heading"><div><h2 id="forecast-timeline">Compare work periods</h2><p>Compare temperature and humidity at the original BMKG intervals.</p></div></div><div className="forecast-timeline">{periods.map(period => <button key={period.start} className="forecast-period-card" aria-pressed={hour === period.start} onClick={() => setHour(period.start)}><CloudSunIcon size={22} weight={hour === period.start ? "fill" : "regular"} /><span>{period.forecast ? forecastPeriodLabel(period.forecast) : jam(period.start)}</span><strong>{period.forecast ? `${fmt(period.forecast.suhu)} °C` : "No data yet"}</strong><small>{period.forecast ? `${period.forecast.kondisi ?? "Forecast"} · RH ${fmt(period.forecast.kelembapan)}%` : "Waiting for BMKG"}</small></button>)}</div>{peak && low && <p className="px-5 pb-5 text-sm text-muted-foreground">Highest temperature in available data: {jam(peak.jamMulai)} ({fmt(peak.suhu)} °C). Lowest: {jam(low.jamMulai)} ({fmt(low.suhu)} °C). Compare to prepare schedules; HSE still reviews work fitness using WBGT.</p>}</section>
  </>
}

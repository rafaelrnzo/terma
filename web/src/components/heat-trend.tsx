"use client"

import { useState } from "react"
import Link from "next/link"
import { ThermometerIcon } from "@phosphor-icons/react/dist/csr/Thermometer"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { InfoIcon } from "@phosphor-icons/react/dist/csr/Info"
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin"
import { WbgtChart } from "@/components/wbgt-chart"
import { QualityBadge } from "@/components/status"
import { overviewZones } from "@/lib/overview"
import { heatSeries } from "@/lib/heat-series"
import { useApp } from "@/lib/store"

export function HeatTrend() {
  const { state, user } = useApp()
  const [code, setCode] = useState("COR_B")
  if (!user) return null
  const zones = overviewZones(state, user, 12)
  const zone = zones.find(item => item.kode === code) ?? zones[0]
  const points = heatSeries(zone, state.tanggal)
  const observed = points.filter(point => point.value !== null)
  const hasGaps = observed.length !== points.length
  const peak = observed.length ? Math.max(...observed.map(point => point.value ?? -Infinity)) : null
  return <section className="summon-panel" aria-labelledby="heat-title">
    <div className="panel-heading"><div><h2 id="heat-title">Zone heat profile</h2><p>WBGT / ISBB · shift interval 08:00–16:00</p></div><Link href="/monitoring?tab=isbb" className="panel-link">Measurements<ArrowUpRightIcon size={14} /></Link></div>
    <div className="chart-body">
      <div className="zone-selector" data-tour="zones" role="group" aria-label="Select chart zone">{zones.map(item => <button key={item.kode} className="zone-select" aria-pressed={item.kode === zone.kode} onClick={() => setCode(item.kode)}><MapPinIcon size={14} weight={item.kode === zone.kode ? "fill" : "regular"} />{item.nama.replace("Zone ", "").split(" (")[0]}</button>)}</div>
      <div className="chart-readout" data-tour="reading"><div><strong>{peak === null ? "—" : peak.toLocaleString("en-GB", { minimumFractionDigits: 1 })}<span>°C</span></strong><p>{peak === null ? "No valid measurements yet" : "Peak reading in selected shift"}</p></div><QualityBadge kualitas={zone.kualitas} /></div>
      {!observed.length ? <div className="page-empty min-h-56"><ThermometerIcon size={30} /><p>Direct measurements not yet available.</p><p>Forecasts do not replace sensor readings.</p><Link className="panel-link" href="/monitoring?tab=isbb">Complete measurements<ArrowUpRightIcon /></Link></div> : hasGaps ? <div className="min-h-56"><p className="inline-note">Readings have gaps. Values are shown per hour without connecting missing intervals.</p><div className="mt-5 grid grid-cols-4 gap-3">{points.map(point => <div key={point.label} className="rounded-md border p-3 text-xs"><p className="text-muted-foreground">{point.label}</p><p className="mt-2 font-medium">{point.value === null ? "Not yet available" : `${point.value} °C`}</p></div>)}</div></div> : <div role="img" aria-label={`WBGT chart ${zone.nama}, peak ${peak} degrees Celsius`} data-heat-chart>
        <WbgtChart points={points} />
      </div>}
      <div className="chart-footer"><span className="flex items-center gap-2"><span className="status-dot text-primary" />{observed.length} / {points.length} intervals with valid readings</span><span className="flex items-center gap-1.5"><InfoIcon size={14} />Limits follow workload & HSE plan</span></div>
      <details className="mt-3 text-xs text-muted-foreground"><summary className="cursor-pointer py-2">Hourly values and sources</summary><ul className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">{points.map(point => <li key={point.label}>{point.label} · {point.value === null ? "Not yet available" : `${point.value} °C`} · {point.quality}</li>)}</ul></details>
    </div>
  </section>
}

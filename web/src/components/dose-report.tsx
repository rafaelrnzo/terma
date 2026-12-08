"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { lingkupPekerja } from "@/lib/access"
import { compliance, dailyDose, overtimeMinutes } from "@/lib/heat-dose"
import { currentShift } from "@/lib/management-state"
import { useApp } from "@/lib/store"

const number = (value: number, digits = 1) => value.toLocaleString("en-GB", { maximumFractionDigits: digits })
const hours = (value: number) => `${number(value)} h`

/** End-of-shift (17:00) summary: hours on site, overtime, daily heat dose, drink deficit and planned vs actual minutes. */
export function DoseReport() {
  const { state, user } = useApp()
  const shift = currentShift(state)
  if (!shift || !user) return null
  const rows = lingkupPekerja(user, shift.workspace.pekerja).map(worker => ({ worker, dose: dailyDose(shift, worker.kode), overtime: overtimeMinutes(shift, worker.kode), minutes: compliance(shift, worker.kode) }))
  return <section className="summon-panel mt-6" aria-labelledby="dose-title">
    <div className="panel-heading"><div><h2 id="dose-title">Heat dose & compliance</h2><p>Dose = Σ (WBGT′ − 25 °C) × workload weight per hour on site × (1 + 0.5 × drink deficit). Hours on site run from check-in to check-out.</p></div></div>
    <div className="table-scroll" role="region" aria-label="Heat dose per worker" tabIndex={0}><Table><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>Hours on site</TableHead><TableHead>Overtime</TableHead><TableHead>Daily dose</TableHead><TableHead>Drink deficit</TableHead><TableHead>Minutes planned / reported / verified</TableHead></TableRow></TableHeader>
      <TableBody>{rows.map(({ worker, dose, overtime, minutes }) => <TableRow key={worker.kode}>
        <TableCell><p className="font-medium">{worker.nama}</p><p className="text-xs text-muted-foreground">{worker.kode}</p></TableCell>
        <TableCell className="tabular-nums">{dose ? hours(dose.hoursOnSite) : "Not checked in"}</TableCell>
        <TableCell className="tabular-nums">{overtime ? `${overtime} min` : "—"}</TableCell>
        <TableCell className="tabular-nums">{dose ? `${number(dose.dose)} °C·h` : "—"}{dose?.missingHours ? <p className="text-xs text-muted-foreground">{dose.missingHours} h without WBGT</p> : null}</TableCell>
        <TableCell className="tabular-nums">{dose ? `${Math.round(dose.deficit * 100)}%` : "—"}</TableCell>
        <TableCell className="tabular-nums">{minutes.planned} / {minutes.reported ?? "—"} / {minutes.verified ?? "—"}</TableCell>
      </TableRow>)}</TableBody></Table></div>
    <p className="border-t p-5 text-xs text-muted-foreground">Dose is a cumulative exposure indicator for screening, not a diagnosis. Without a check-out, hours on site are counted until 17:00.</p>
  </section>
}

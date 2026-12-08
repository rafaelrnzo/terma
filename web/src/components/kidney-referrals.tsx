"use client"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DOSE_RULES, kidneyReferrals } from "@/lib/heat-dose"
import { useApp } from "@/lib/store"

const STATUS = { RUJUK: { variant: "riskRed", label: "Refer for creatinine / eGFR check" }, PANTAU_KETAT: { variant: "riskYellow", label: "Monitor closely" }, PANTAU: { variant: "kualitas", label: "Monitor" } } as const
const dose = (value: number) => value.toLocaleString("en-GB", { maximumFractionDigits: 0 })

/** Klinik only: cumulative heat dose (D30/D90/D180) and the kidney screening list. TERMA screens and refers; the doctor diagnoses. */
export function KidneyReferrals() {
  const { state, user } = useApp()
  if (user?.role !== "KLINIK" && user?.role !== "ADMIN") return null
  const { p75, rows } = kidneyReferrals(state)
  return <section className="summon-panel mt-6" aria-labelledby="kidney-title">
    <div className="panel-heading"><div><h2 id="kidney-title">Kidney check referrals</h2><p>{p75 === null ? `The site P75 threshold becomes available once a worker has ≥ ${DOSE_RULES.minHistoryDays} days of dose data.` : `Refer when D90 ≥ site P75 (${dose(p75)} °C·h) and there is ≥ 1 kidney risk factor.`}</p></div></div>
    <div className="table-scroll" role="region" aria-label="Cumulative dose and referrals" tabIndex={0}><Table><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>D30</TableHead><TableHead>D90</TableHead><TableHead>D180</TableHead><TableHead>Risk factors</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
      <TableBody>{rows.map(row => <TableRow key={row.worker.kode}>
        <TableCell><p className="font-medium">{row.worker.nama}</p><p className="text-xs text-muted-foreground">{row.worker.kode} · {row.days} days of data</p></TableCell>
        <TableCell className="tabular-nums">{dose(row.d30)}</TableCell>
        <TableCell className="tabular-nums">{dose(row.d90)}</TableCell>
        <TableCell className="tabular-nums">{dose(row.d180)}</TableCell>
        <TableCell>{row.factors.length ? row.factors.join(", ") : <span className="text-muted-foreground">Not recorded / no MCU consent</span>}</TableCell>
        <TableCell><Badge variant={STATUS[row.status].variant}>{STATUS[row.status].label}</Badge></TableCell>
      </TableRow>)}</TableBody></Table></div>
    <p className="border-t p-5 text-xs text-muted-foreground">Risk factors: hypertension, diabetes, age ≥ {DOSE_RULES.kidneyAge}, history of heat illness. Diagnosis by a doctor.</p>
  </section>
}

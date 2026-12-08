"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { waterVisits } from "@/lib/water-visits"
import { useApp } from "@/lib/store"

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" })

export function WaterVisitLog({ date, code, compact = false }: { date: string; code?: string; compact?: boolean }) {
  const { state, user } = useApp()
  if (!user) return null
  const visits = waterVisits(state, user, date, code)
  if (compact) return <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{visits[0] ? `Last drink ${time(visits[0].observedAt)} · ${visits.length} visit${visits.length === 1 ? "" : "s"}` : "No drinking records yet"}</p>
  return <section className="summon-panel" aria-label={code ? "Worker drinking log" : "Water Station drinking log"}>
    <div className="panel-heading"><div><h3 className="font-semibold">Drinking log</h3><p>{visits.length} visit{visits.length === 1 ? "" : "s"} recorded · newest first</p></div></div>
    <Table aria-label="Drinking visit history"><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Worker</TableHead><TableHead>Activity</TableHead><TableHead>Device</TableHead></TableRow></TableHeader>
      <TableBody>{visits.slice(0, 20).map(visit => <TableRow key={visit.id}>
        <TableCell className="tabular-nums">{time(visit.observedAt)}</TableCell>
        <TableCell><p className="font-medium">{visit.name}</p><p className="text-xs text-muted-foreground">{visit.code}</p></TableCell>
        <TableCell>Drinking visit{visit.demo && <p className="text-xs text-muted-foreground">Raya demo mapping</p>}</TableCell>
        <TableCell>{visit.deviceId}<p className="text-xs text-muted-foreground">{visit.origin}</p></TableCell>
      </TableRow>)}</TableBody></Table>
    {!visits.length && <p className="p-5 text-sm text-muted-foreground">No Water Station taps recorded for workers on this date.</p>}
    <p className="border-t p-5 text-xs text-muted-foreground">Each tap is one visit record, not a measurement of the volume of water drunk.</p>
  </section>
}

export function WaterVisitNotifications() {
  const { state, user, ready } = useApp()
  const mounted = useRef<number | null>(null)
  const seen = useRef(new Set<string>())
  useEffect(() => {
    mounted.current ??= Date.now()
    if (!ready || !user) return
    for (const visit of waterVisits(state, user, state.tanggal)) {
      if (seen.current.has(visit.id)) continue
      seen.current.add(visit.id)
      if (visit.origin === "AKTUAL" && Date.parse(visit.observedAt) >= mounted.current) toast.info(`${visit.name} · drinking visit`, { id: visit.id, description: `${time(visit.observedAt)} · ${visit.deviceId}` })
    }
  }, [ready, state, user])
  return null
}

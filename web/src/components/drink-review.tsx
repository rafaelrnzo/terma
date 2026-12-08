"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { lingkupPekerja } from "@/lib/access"
import { REGU } from "@/lib/config"
import { drinkLog, isRayaWaterDemo } from "@/lib/drink-monitor"
import { currentShift, managementOf } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import { WaterVisitLog } from "@/components/water-visit-log"

const clock = (time: number) => new Date(time).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })

/** Water Station drink record per shift participant: visits, last drink, and the gap against the target interval. */
export function DrinkReview() {
  const { state, user } = useApp()
  const [query, setQuery] = useState("")
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer) }, [])
  const shift = currentShift(state)
  if (!shift || !user) return null
  const cards = new Map(managementOf(state).workers.map(worker => [worker.kode, worker.kartuUid]))
  const demo = isRayaWaterDemo(shift)
  const rows = lingkupPekerja(user, shift.workspace.pekerja).map(worker => ({ worker, card: cards.get(worker.kode), log: drinkLog(shift, worker.kode, now) }))
  const overdue = rows.filter(row => row.log.overdue).length
  const online = rows.some(row => row.log.online)
  const filtered = rows.filter(({ worker }) => `${worker.nama} ${worker.kode}`.toLocaleLowerCase("id").includes(query.trim().toLocaleLowerCase("id")))
  return <section className="summon-panel" aria-labelledby="drink-title">
    <div className="panel-heading"><div><h2 id="drink-title">Drinking at the Water Station</h2><p>{online ? `${overdue} ${overdue === 1 ? "participant has" : "participants have"} exceeded the target drink interval` : "The Water Station has not sent a status yet. Drink intervals are not assessed."}</p></div></div>
    <div className="border-b p-5"><div className="max-w-sm space-y-2"><Label htmlFor="drink-search">Search workers</Label><Input id="drink-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name or ID" /></div></div>
    <Table aria-label="Shift participant drink records"><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>Visits today</TableHead><TableHead>Last drink</TableHead><TableHead>Interval</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
      <TableBody>{filtered.map(({ worker, card, log }) => <TableRow key={worker.kode}>
        <TableCell><p className="font-medium">{worker.nama}</p><p className="text-xs text-muted-foreground">{worker.kode} · {REGU.find(crew => crew.kode === worker.reguKode)?.nama ?? worker.reguKode}</p></TableCell>
        <TableCell className="tabular-nums">{log.visits}</TableCell>
        <TableCell className="tabular-nums">{log.lastVisit ? clock(log.lastVisit) : "—"}</TableCell>
        <TableCell className="tabular-nums">{log.gapMinutes === undefined ? "—" : `${log.gapMinutes} min`}</TableCell>
        <TableCell>{!card && !demo ? <Badge variant="kualitas">Card not registered</Badge> : !log.online ? <Badge variant="kualitas">Water Station not connected</Badge> : log.overdue ? <Badge variant="riskYellow">Interval over {log.limitMinutes} min</Badge> : <Badge variant="riskGreen">On target</Badge>}</TableCell>
      </TableRow>)}</TableBody></Table>
    {!filtered.length && <p className="p-6 text-sm text-muted-foreground">No matching participants.</p>}
    <p className="border-t p-5 text-xs text-muted-foreground">Visits are recorded when a worker taps their card at the Water Station. This record flags gaps between visits, not the volume of water drunk.</p>
    <WaterVisitLog date={shift.tanggal} />
  </section>
}

"use client"

import { useState } from "react"
import Link from "next/link"
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle"
import { ClockIcon } from "@phosphor-icons/react/dist/csr/Clock"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OptionSelect } from "@/components/ui/option-select"
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table"
import { currentShift } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import { lingkupPekerja } from "@/lib/access"
import { REGU } from "@/lib/config"
import { CHECKIN_METHOD_LABEL } from "@/lib/kiosk-entry"
import { ResetAttendanceButtons } from "@/components/kiosk/reset-attendance-buttons"

export const HEALTH_STATUS_LABEL = { TANPA_PEMBATASAN: "No restrictions on document", DENGAN_PEMBATASAN: "Work restrictions apply", PERLU_TINJAU: "Follow-up needed" }

/** Attendance projection only: clinical answers stay in Clinic. */
export function ShiftHealthReview() {
  const { state, user } = useApp()
  const [query,setQuery] = useState("")
  const [status,setStatus] = useState("ALL")
  const shift = currentShift(state)
  if (!shift || !user) return null
  const rows = lingkupPekerja(user, shift.workspace.pekerja).map(worker => ({ worker, checkin:shift.readiness?.checkins.find(row => row.pekerjaKode === worker.kode) }))
  const checked = rows.filter(row => row.checkin).length
  const canReset = (user.role === "ADMIN" || user.role === "HSE") && shift.status !== "CLOSED"
  const filtered = rows.filter(({worker,checkin}) => `${worker.nama} ${worker.kode} ${REGU.find(crew=>crew.kode===worker.reguKode)?.nama}`.toLocaleLowerCase("id").includes(query.trim().toLocaleLowerCase("id")) && (status === "ALL" || (status === "DONE" ? !!checkin : !checkin)))
  return <section className="summon-panel health-review" data-guide="health-checkin" aria-labelledby="attendance-title">
    <div className="panel-heading"><div><h2 id="attendance-title">Worker attendance</h2><p>{checked}/{rows.length} participants checked in</p></div><Button asChild variant="outline"><Link href={user.role === "KLINIK" ? "/klinik" : "/kiosk"}>{user.role === "KLINIK" ? "Open Clinic inbox" : "Open attendance screen"}</Link></Button></div>
    <div className="grid gap-4 border-b p-5 sm:grid-cols-[minmax(0,1fr)_14rem]"><div className="space-y-2"><Label htmlFor="attendance-search">Search workers</Label><Input id="attendance-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Name, ID, or crew" /></div><div className="space-y-2"><Label htmlFor="attendance-status">Attendance status</Label><OptionSelect id="attendance-status" value={status} onValueChange={setStatus} options={[{value:"ALL",label:"All participants"},{value:"DONE",label:"Checked in"},{value:"PENDING",label:"Not checked in"}]} /></div></div>
    <div className="overflow-x-auto"><Table aria-label="Shift participant attendance"><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>Crew</TableHead><TableHead>Attendance status</TableHead><TableHead>Check-in time</TableHead><TableHead>Method</TableHead>{canReset && <TableHead>Reset</TableHead>}</TableRow></TableHeader><TableBody>{filtered.map(({worker,checkin}) => <TableRow key={worker.kode}><TableCell><strong className="font-medium">{worker.nama}</strong><p className="mt-1 text-xs text-muted-foreground">{worker.kode}</p></TableCell><TableCell>{REGU.find(crew=>crew.kode===worker.reguKode)?.nama ?? worker.reguKode}</TableCell><TableCell><Badge variant="outline" className={checkin ? "border-success/30 bg-success/10 text-success" : "text-muted-foreground"}>{checkin ? <CheckCircleIcon /> : <ClockIcon />}{checkin ? "Checked in" : "Not checked in"}</Badge></TableCell><TableCell className="tabular-nums">{checkin ? new Date(checkin.waktu).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}) : "—"}</TableCell><TableCell>{checkin ? checkin.metode ? CHECKIN_METHOD_LABEL[checkin.metode] : "TERMA" : "—"}</TableCell>{canReset && <TableCell>{checkin ? <ResetAttendanceButtons workerCode={worker.kode} hasDeparture={!!checkin.pulang} compact /> : "—"}</TableCell>}</TableRow>)}{!filtered.length && <TableRow><TableCell colSpan={canReset ? 6 : 5} className="py-10 text-center text-muted-foreground">{rows.length ? "No workers match the filter." : "No shift participants in your scope yet."}</TableCell></TableRow>}</TableBody></Table></div>
    {!shift.readiness && <p className="border-t p-5 text-xs text-muted-foreground">This older shift has no check-in records.</p>}
    <p className="border-t p-5 text-xs text-muted-foreground" role="status">{filtered.length} of {rows.length} participants</p>
  </section>
}

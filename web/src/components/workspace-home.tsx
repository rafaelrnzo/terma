"use client"

import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank"
import { SparkleIcon } from "@phosphor-icons/react/dist/csr/Sparkle"
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle"
import { PageHeader } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { ShiftForm } from "@/components/shift-form"
import { RoleTaskBoard } from "@/components/role-task-board"
import { managementOf, shiftLabel } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"
import { lingkupPekerja } from "@/lib/access"
import { REGU } from "@/lib/config"
import { ROLE_WORKSPACE } from "@/lib/navigation"

export default function ShiftListPage() {
  const { state, user, dispatch } = useApp()
  if (!user) return null
  const management = managementOf(state)
  const workers = lingkupPekerja(user, management.workers).filter(worker => !worker.diarsipkan)
  const shifts = management.shifts.filter(shift => user.role !== "MANDOR" || shift.workspace.pekerja.some(worker => worker.reguKode === user.reguKode)).toSorted((a, b) => b.tanggal.localeCompare(a.tanggal))
  const ongoing = shifts.find(shift => shift.id === management.activeId && shift.status !== "CLOSED") ?? shifts.find(shift => shift.status !== "CLOSED")
  const persona = ROLE_WORKSPACE[user.role]
  const crew = REGU.find(row => row.kode === user.reguKode)
  return <>
    <div className="page-title-row"><PageHeader title={user.role === "HSE" ? "Shift home" : persona.title} summary={crew?.nama ?? "Construction site · Site 1"} /><div className="flex flex-wrap gap-2">{(user.role === "HSE" || user.role === "ADMIN") && <ShiftForm />}{ongoing && <Button asChild variant="outline"><Link href={`/shift/${ongoing.id}`} onClick={()=>dispatch({type:"BUKA_SHIFT",shiftId:ongoing.id})}>{ongoing.nama} summary<ArrowRightIcon /></Link></Button>}</div></div>
    {user.role === "ADMIN" && <section className="summon-panel p-5" aria-label="Admin access"><h2 className="font-heading text-lg font-semibold">Access to all modules</h2><p className="mt-1 text-sm text-muted-foreground">Monitor operations, worker data, reports, and Clinic follow-up from one account.</p><div className="mt-4 flex flex-wrap gap-2">{[["Workers & data", "/impor"], ["Attendance", "/monitoring?tab=absensi"], ["Clinic", "/klinik"], ["Reports", "/laporan"], ["Attendance kiosk", "/kiosk"]].map(([label, href]) => <Button key={href} asChild variant="outline"><Link href={href}>{label}<ArrowRightIcon /></Link></Button>)}</div></section>}
    {(user.role === "HSE" || user.role === "ADMIN") && <section className="assistant-home-entry"><span aria-hidden><SparkleIcon size={20} weight="fill" /></span><div><h2>Need a quick briefing before the shift?</h2><p>Try the shift assistant with simulated data and answers.</p></div><Button asChild variant="outline"><Link href="/asisten">Open assistant <ArrowRightIcon /></Link></Button></section>}
    <div className="role-metrics" aria-label="Workspace summary"><div><span>{user.role === "MANDOR" ? "Your crew's workers" : "Active workers"}</span><strong>{workers.length}</strong></div><div><span>Shifts prepared</span><strong>{shifts.filter(shift => shift.status === "DRAFT").length}</strong></div><div><span>Shifts running</span><strong>{shifts.filter(shift => shift.status === "ACTIVE").length}</strong></div><div><span>Shifts completed</span><strong>{shifts.filter(shift => shift.status === "CLOSED").length}</strong></div></div>
    <RoleTaskBoard shift={ongoing} workerCount={workers.length} />
    <section className="summon-panel" data-guide="shift-list"><div className="panel-heading"><h2>{user.role === "MANDOR" ? "Your crew's shifts" : "Shift list"} <span className="text-muted-foreground">({shifts.length})</span></h2><CalendarBlankIcon size={20} /></div><div className="divide-y">{shifts.map(shift => <article key={shift.id} className="shift-list-row"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{shift.nama}</h3><span className="shift-status" data-status={shift.status}>{shift.status === "CLOSED" && <CheckCircleIcon size={13} />}{shiftLabel(shift.status)}</span></div><p className="mt-2 text-sm text-muted-foreground">{tanggalLabel(shift.tanggal)} · {lingkupPekerja(user, shift.workspace.pekerja).length} participants{user.role === "MANDOR" && ` · ${crew?.nama}`}</p></div><Button asChild variant="outline"><Link href={`/shift/${shift.id}`} onClick={() => dispatch({ type: "BUKA_SHIFT", shiftId: shift.id })}>{shift.status === "CLOSED" ? "View shift results" : "Open shift"}<ArrowRightIcon /></Link></Button></article>)}</div>{!shifts.length && <div className="p-6"><h3 className="font-medium">No shifts yet{user.role === "MANDOR" ? " for your crew" : ""}</h3><p className="mt-2 text-sm text-muted-foreground">{user.role === "HSE" ? "Create a shift to schedule workers." : "Waiting for HSE scheduling."}</p></div>}</section>
  </>
}

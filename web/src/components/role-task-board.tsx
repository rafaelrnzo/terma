"use client"

import Link from "next/link"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { useApp } from "@/lib/store"
import { managementOf } from "@/lib/management-state"
import { shiftTaskFlow } from "@/lib/shift-task-flow"
import { JAM_SHIFT } from "@/lib/config"
import type { ShiftRecord } from "@/lib/management-types"

export function RoleTaskBoard({ shift, workerCount }: { shift?: ShiftRecord; workerCount: number }) {
  const { state, user } = useApp()
  if (!user) return null
  const flow = shift ? shiftTaskFlow({ ...state, ...shift.workspace, tanggal: shift.tanggal, management: { ...managementOf(state), activeId: shift.id } }, user) : null
  const zones = new Set(shift?.workspace.penugasan.map(assignment => assignment.zonaKode))
  const readings = shift?.workspace.bacaan.filter(reading => reading.tanggal === shift.tanggal && zones.has(reading.zonaKode)).length ?? 0
  const tasks = user.role === "PETUGAS_DATA" ? [
    { title: "Active workers", count: workerCount, unit: "workers", href: "/impor" },
    ...(shift ? [{ title: "WBGT readings", count: readings, unit: `/ ${zones.size * JAM_SHIFT.length} intervals`, href: "/monitoring?tab=isbb" },{ title: "Check-in", count: shift.readiness?.checkins.length ?? 0, unit: `/ ${shift.workspace.pekerja.length} workers`, href: "/monitoring?tab=absensi" }] : []),
  ] : !shift ? [] : user.role === "MANDOR" ? [
    { title: "Incoming instructions", count: flow?.actions.filter(action => action.status === "DISAMPAIKAN").length ?? 0, unit: "awaiting acknowledgement", href: "/instruksi" },
    { title: "To report", count: flow?.actions.filter(action => action.status === "DIAKUI" || action.status === "BELUM_SELESAI").length ?? 0, unit: "actions", href: "/tindakan" },
    { title: "Awaiting HSE", count: flow?.actions.filter(action => action.status === "TINDAKAN_DILAPORKAN").length ?? 0, unit: "reports", href: "/tindakan" },
  ] : [
    ...(shift.workspace.konfirmasi.length < shift.workspace.pekerja.length ? [{title:"Confirm acclimatisation",count:shift.workspace.pekerja.length-shift.workspace.konfirmasi.length,unit:"workers not yet confirmed",href:"/paparan"}] : []),
    { title: "Review plans", count: flow?.plans.filter(plan => !plan.disetujuiOleh).length ?? 0, unit: "not yet approved", href: "/rencana" },
    { title: "Verify reports", count: flow?.actions.filter(action => action.status === "TINDAKAN_DILAPORKAN").length ?? 0, unit: "awaiting review", href: "/tindakan" },
  ]
  if (!tasks.length) return null
  return <section className="work-queue" aria-label="Work list"><div className="section-title-row"><h2>{user.role === "PETUGAS_DATA" ? "Data preparation" : "Needs follow-up"}</h2>{shift && <span>{shift.nama}</span>}</div><div className="work-queue-grid" data-count={tasks.length}>{tasks.map(task => <Link href={task.href} key={task.title} className="summon-panel work-queue-card"><span>{task.title}<ArrowUpRightIcon size={18} /></span><strong>{task.count}</strong><small>{task.unit}</small></Link>)}</div></section>
}

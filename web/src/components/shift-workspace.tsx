"use client"

import Link from "next/link"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check"
import { ClipboardTextIcon } from "@phosphor-icons/react/dist/csr/ClipboardText"
import { ReviewStateBadge } from "@/components/status"
import { PageHeader } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ShiftForm } from "@/components/shift-form"
import { ConfirmAction } from "@/components/confirm-action"
import { currentShift, shiftLabel } from "@/lib/management-state"
import { useApp, useIzin } from "@/lib/store"
import { scopedWorkspace, tanggalLabel } from "@/lib/workspace"
import { workflow } from "@/lib/workflow"
import { pageAllowedFor } from "@/lib/navigation"
import { REGU, TUGAS, ZONA } from "@/lib/config"

export function ShiftWorkspace() {
  const { state: workspace, user, dispatch } = useApp()
  const izin = useIzin()
  const shift = currentShift(workspace)
  if (!user || !shift) return null
  const state = scopedWorkspace(workspace, user)
  const progress = workflow(state, user)
  const plans = state.rencana.filter(plan => !plan.digantikan)
  const ids = new Set(plans.map(plan => plan.id))
  const actions = state.tindakan.filter(action => ids.has(action.rencanaId))
  const nextModule = progress.find(item=>["/paparan","/rencana","/instruksi","/tindakan"].includes(item.href) && !item.selesai && pageAllowedFor(user,item.href))
  const editable = shift.status === "DRAFT" && !state.rencana.some(plan => plan.disetujuiOleh) && !state.tindakan.length
  return <>
    <Link href="/ringkasan" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeftIcon />Shift list</Link>
    <div className="flex flex-wrap items-start justify-between gap-4"><PageHeader title={shift.nama} summary={`${tanggalLabel(shift.tanggal)} · ${state.pekerja.length} worker${state.pekerja.length===1?"":"s"} · Site 1`} /><span className="shift-status" data-status={shift.status}>{shiftLabel(shift.status)}</span></div>
    <div className="mb-6 flex flex-wrap gap-2"><Button asChild><Link href={shift.status === "CLOSED" ? "/laporan" : nextModule?.href ?? "/monitoring"}>{shift.status === "CLOSED" ? "View final report" : nextModule?.label ?? "Shift monitoring"}<ArrowRightIcon /></Link></Button>{pageAllowedFor(user,"/laporan") && <Button asChild variant="outline"><Link href="/laporan">Shift report</Link></Button>}{editable && izin("KELOLA_SHIFT") && <><ShiftForm shift={shift} /><ConfirmAction label="Delete draft" title="Delete shift draft?" description="The draft is deleted. The worker master data is kept." onConfirm={() => dispatch({type:"HAPUS_SHIFT",shiftId:shift.id})} /></>}</div>
    {shift.status === "CLOSED" && <p className="mb-6 rounded-lg border bg-secondary p-4 text-sm" data-guide="closed-shift">Shift closed by {shift.ditutupOleh} on {shift.ditutupPada && new Date(shift.ditutupPada).toLocaleString("en-GB")}. The plan and report are locked.</p>}
    <div className="role-metrics" aria-label="Shift summary"><div><span>Participants</span><strong>{state.pekerja.length}</strong></div><div><span>Plans approved</span><strong>{plans.filter(plan=>plan.disetujuiOleh).length}<small> / {plans.length}</small></strong></div><div><span>Reports awaiting verification</span><strong>{actions.filter(action=>action.status==="TINDAKAN_DILAPORKAN").length}</strong></div><div><span>Actions verified</span><strong>{actions.filter(action=>action.status==="TERVERIFIKASI").length}<small> / {actions.length}</small></strong></div></div>
    <section className="summon-panel mb-6" data-guide="shift-modules"><div className="panel-heading"><h2>Shift operations</h2><span className="text-xs text-muted-foreground">Preparation → approval → execution</span></div><div className="module-worklist">{progress.filter(item=>item.href!=="/impor" && pageAllowedFor(user,item.href)).map(item=><Link key={item.href} href={item.href} data-complete={item.selesai}><span className="module-step-icon">{item.selesai ? <CheckIcon size={18} /> : <ClipboardTextIcon size={18} />}</span><span><strong>{item.label}</strong><small>{item.progress}</small></span><ArrowRightIcon size={16} /></Link>)}</div></section>
    <section className="summon-panel" data-guide="shift-participants"><div className="panel-heading"><h2>Participants & assignments</h2><span className="text-xs text-muted-foreground">Shift snapshot · {shift.tanggal}</span></div><Table aria-label="Shift participants and assignments"><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>Crew</TableHead><TableHead>Task</TableHead><TableHead>Zone</TableHead><TableHead>Acclimatisation</TableHead></TableRow></TableHeader><TableBody>{state.pekerja.map(worker=>{const assignment=state.penugasan.find(row=>row.pekerjaKode===worker.kode);const confirmation=state.konfirmasi.find(row=>row.pekerjaKode===worker.kode);return <TableRow key={worker.kode}><TableCell>{pageAllowedFor(user,`/pekerja/${worker.kode}`) ? <Link href={`/pekerja/${worker.kode}`} className="font-medium text-primary">{worker.nama}</Link> : <strong className="font-medium">{worker.nama}</strong>}<p className="mt-1 text-xs text-muted-foreground">{worker.kode}</p></TableCell><TableCell>{REGU.find(row=>row.kode===worker.reguKode)?.nama}</TableCell><TableCell>{TUGAS.find(row=>row.kode===assignment?.tugasKode)?.nama}</TableCell><TableCell>{ZONA.find(row=>row.kode===assignment?.zonaKode)?.nama}</TableCell><TableCell><ReviewStateBadge state={confirmation ? "reviewed" : "pending"} />{confirmation && <p className="mt-1 text-xs text-muted-foreground">{confirmation.profil==="NORMAL" ? "Normal" : `Day ${confirmation.hariAdaptasi}`}</p>}</TableCell></TableRow>})}</TableBody></Table></section>
  </>
}

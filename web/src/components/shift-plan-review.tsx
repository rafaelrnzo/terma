"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OptionSelect } from "@/components/ui/option-select"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { QualityBadge, RiskBadge, StatusChip, ReviewStateBadge } from "@/components/status"
import { ConfirmAction } from "@/components/confirm-action"
import { rencanaAktif, useApp, useIzin } from "@/lib/store"
import { currentShift } from "@/lib/management-state"
import { scopedWorkspace } from "@/lib/workspace"
import { REGU, ZONA } from "@/lib/config"

export function ShiftPlanReview() {
  const { state: workspace, user, dispatch } = useApp()
  const izin = useIzin()
  const [selected,setSelected] = useState<string[]>([])
  const [query,setQuery] = useState("")
  const [crew,setCrew] = useState("")
  const [status,setStatus] = useState("ALL")
  if (!user) return null
  const state = scopedWorkspace(workspace,user), shift = currentShift(workspace)
  const rank = { MERAH:0, DATA_KURANG:1, KUNING:2, HIJAU:3 }
  const all = rencanaAktif(state)
  const plans = all.filter(plan=>{const worker=state.pekerja.find(row=>row.kode===plan.pekerjaKode);return `${worker?.nama} ${plan.pekerjaKode}`.toLocaleLowerCase("en-GB").includes(query.toLocaleLowerCase("en-GB")) && (!crew || worker?.reguKode===crew) && (status==="ALL" || (status==="PENDING" ? !plan.disetujuiOleh : !!plan.disetujuiOleh))}).toSorted((a,b)=>(rank[a.riskColour ?? "DATA_KURANG"]-rank[b.riskColour ?? "DATA_KURANG"]) || Number(!!a.disetujuiOleh)-Number(!!b.disetujuiOleh))
  const approved = all.filter(plan=>plan.disetujuiOleh).length
  const eligible = plans.filter(plan=>!plan.disetujuiOleh && plan.riskColour === "HIJAU" && plan.intervals.every(row=>row.kualitas === "TERUKUR" || row.kualitas === "REPLAY"))
  const selectedPlans = eligible.filter(plan=>selected.includes(plan.id))
  if (!state.rencanaDihitung) return <div className="space-y-4"><h2 className="font-semibold">Draft plans not yet calculated</h2><p className="text-sm text-muted-foreground">Complete assignments, adaptation and heat sources in the related modules.</p><Button disabled={!izin("HITUNG_RENCANA")} onClick={()=>dispatch({type:"HITUNG_RENCANA"})}>Calculate shift plans</Button></div>
  return <div data-guide="plans" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground" role="status">{approved}/{state.pekerja.length} plans approved · red and insufficient-data first</p><Button variant="outline" disabled={!izin("SETUJUI_RENCANA") || !selectedPlans.length} onClick={()=>{for(const plan of selectedPlans)dispatch({type:"SETUJUI",rencanaId:plan.id});setSelected([])}}>Approve selected green ({selectedPlans.length})</Button></div>
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem_14rem]"><div className="space-y-2"><Label htmlFor="plan-search">Search workers</Label><Input id="plan-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Worker name or ID" /></div><div className="space-y-2"><Label htmlFor="plan-crew">Crew</Label><OptionSelect id="plan-crew" value={crew} onValueChange={setCrew} options={[{value:"",label:"All crews"},...REGU.map(row=>({value:row.kode,label:row.nama}))]} /></div><div className="space-y-2"><Label htmlFor="plan-status">Approval</Label><OptionSelect id="plan-status" value={status} onValueChange={setStatus} options={[{value:"ALL",label:"All plans"},{value:"PENDING",label:"Not approved"},{value:"APPROVED",label:"Approved"}]} /></div></div>
    <Table aria-label="Shift plans per worker"><TableHeader><TableRow><TableHead><span className="sr-only">Select green plan</span></TableHead><TableHead>Worker · status</TableHead><TableHead>P score</TableHead><TableHead>Zone</TableHead><TableHead>Daily limit</TableHead><TableHead>Source</TableHead><TableHead>Version</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{plans.map(plan=>{const worker=state.pekerja.find(row=>row.kode===plan.pekerjaKode);const canSelect=eligible.some(row=>row.id===plan.id);return <TableRow key={plan.id}><TableCell><input type="checkbox" aria-label={`Select plan for ${worker?.nama}`} disabled={!canSelect || !izin("SETUJUI_RENCANA")} checked={canSelect && selected.includes(plan.id)} onChange={event=>setSelected(previous=>event.target.checked ? [...previous,plan.id] : previous.filter(id=>id!==plan.id))} /></TableCell><TableCell><strong className="font-medium">{worker?.nama}</strong><div className="mt-2">{plan.riskColour ? <RiskBadge colour={plan.riskColour} /> : <StatusChip status={plan.status} />}</div></TableCell><TableCell>{plan.personalScore ?? "—"}</TableCell><TableCell>{ZONA.find(row=>row.kode===plan.zonaKode)?.nama}</TableCell><TableCell>{plan.batasHarianMenit} min<p className="mt-1 text-xs text-muted-foreground">Scheduled {plan.totalKerjaMenit} min</p></TableCell><TableCell><QualityBadge kualitas={plan.kualitas} /></TableCell><TableCell>v{plan.version}<div className="mt-1"><ReviewStateBadge state={plan.disetujuiOleh ? "approved" : "pending"} label={plan.version > 1 && !plan.disetujuiOleh ? "Re-review" : undefined} /></div></TableCell><TableCell><Button asChild variant="outline"><Link href={`/pekerja/${plan.pekerjaKode}#rencana`}>{plan.disetujuiOleh ? "View plan" : "Review plan"}<span className="sr-only"> {worker?.nama}</span></Link></Button></TableCell></TableRow>})}{!plans.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">No plans match the filter.</TableCell></TableRow>}</TableBody></Table>
    {approved === state.pekerja.length && all.length > 0 && <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-secondary p-5"><div><h2 className="font-semibold">All active versions approved</h2><p className="mt-1 text-sm text-muted-foreground">{shift?.status === "DRAFT" ? "Publish the shift so instructions can be shared with crews." : "Instructions and delivery history are managed in the Crew instructions module."}</p></div>{shift?.status === "DRAFT" ? <ConfirmAction label="Publish shift" guide="publish-shift" disabled={!izin("KELOLA_SHIFT")} title="Publish shift?" description="Plan versions have been reviewed. Subsequent data may require re-approval." onConfirm={()=>dispatch({type:"TERBITKAN_SHIFT",shiftId:shift.id})} /> : <Button asChild variant="outline"><Link href="/instruksi">Manage crew instructions</Link></Button>}</div>}
  </div>
}

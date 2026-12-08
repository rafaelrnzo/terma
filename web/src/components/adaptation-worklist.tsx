"use client"

import { useState } from "react"
import { WorkerAdaptation } from "@/components/worker-adaptation"
import { ReviewStateBadge } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OptionSelect } from "@/components/ui/option-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { kandidatUntuk, useApp } from "@/lib/store"
import { scopedWorkspace } from "@/lib/workspace"
import { REGU } from "@/lib/config"

export function AdaptationWorklist() {
  const { state: workspace, user } = useApp()
  const [query,setQuery] = useState("")
  const [filter,setFilter] = useState("ALL")
  const [selected,setSelected] = useState("")
  if (!user) return null
  const state = scopedWorkspace(workspace,user)
  const rows = state.pekerja.map(worker=>({worker,confirmation:state.konfirmasi.find(row=>row.pekerjaKode===worker.kode),candidate:kandidatUntuk(state,worker)}))
  const confirmed = rows.filter(row=>row.confirmation).length
  const filtered = rows.filter(row=>`${row.worker.nama} ${row.worker.kode}`.toLocaleLowerCase("en-GB").includes(query.toLocaleLowerCase("en-GB")) && (filter==="ALL" || (filter==="PENDING" ? !row.confirmation : !!row.confirmation))).toSorted((a,b)=>Number(!!a.confirmation)-Number(!!b.confirmation))
  const opened = rows.find(row=>row.worker.kode===selected)
  return <>
    <section className="summon-panel" data-guide="adaptation"><div className="panel-heading"><div><h2>Adaptation list</h2><p>{confirmed}/{rows.length} workers confirmed</p></div></div>
      <div className="grid gap-4 border-b p-5 sm:grid-cols-[minmax(0,1fr)_15rem]"><div className="space-y-2"><Label htmlFor="adaptation-search">Search workers</Label><Input id="adaptation-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Worker name or ID" /></div><div className="space-y-2"><Label htmlFor="adaptation-status">Confirmation status</Label><OptionSelect id="adaptation-status" value={filter} onValueChange={setFilter} options={[{value:"ALL",label:"All workers"},{value:"PENDING",label:"Not confirmed"},{value:"DONE",label:"Confirmed"}]} /></div></div>
      <Table aria-label="Worker adaptation list"><TableHeader><TableRow><TableHead>Worker</TableHead><TableHead>Crew</TableHead><TableHead>Review trigger</TableHead><TableHead>Review status</TableHead><TableHead>Adaptation day</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{filtered.map(({worker,confirmation,candidate})=><TableRow key={worker.kode}><TableCell><strong className="font-medium">{worker.nama}</strong><p className="mt-1 text-xs text-muted-foreground">{worker.kode}</p></TableCell><TableCell>{REGU.find(row=>row.kode===worker.reguKode)?.nama}</TableCell><TableCell>{candidate.pemicu ? candidate.pemicu==="PEKERJA_BARU" ? "New worker" : candidate.pemicu==="RIWAYAT_TIDAK_LENGKAP" ? "Incomplete history" : "Returning after absence" : "No trigger"}</TableCell><TableCell><ReviewStateBadge state={confirmation ? "reviewed" : "pending"} />{confirmation && <p className="mt-1 text-xs text-muted-foreground">{confirmation.profil==="NORMAL" ? "Normal" : confirmation.profil==="PEKERJA_BARU" ? "New worker" : "Experienced, returning"}</p>}</TableCell><TableCell>{confirmation?.profil==="NORMAL" ? "—" : confirmation?.hariAdaptasi ?? "—"}</TableCell><TableCell><Button variant="outline" aria-label={`Review adaptation for ${worker.nama}`} onClick={()=>setSelected(worker.kode)}>{confirmation ? "View review" : "Review adaptation"}</Button></TableCell></TableRow>)}{!filtered.length && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No workers match the search and filter.</TableCell></TableRow>}</TableBody></Table>
    </section>
    <Dialog open={!!opened} onOpenChange={open=>{if(!open)setSelected("")}}><DialogContent className="sm:max-w-4xl"><DialogHeader><DialogTitle>Adaptation · {opened?.worker.nama}</DialogTitle><DialogDescription>{opened?.worker.kode} · {REGU.find(row=>row.kode===opened?.worker.reguKode)?.nama}</DialogDescription></DialogHeader>{opened && <WorkerAdaptation key={opened.worker.kode} p={opened.worker} compact onSaved={()=>setSelected("")} />}</DialogContent></Dialog>
  </>
}

"use client"

import { OptionSelect } from "@/components/ui/option-select"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { HEALTH_STATUS_LABEL } from "@/components/shift-health-review"
import { managementOf } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import type { WorkHealthStatus, BaselineInput } from "@/lib/worker-readiness"

const statuses: WorkHealthStatus[] = ["TANPA_PEMBATASAN", "DENGAN_PEMBATASAN", "PERLU_TINJAU"]

function BaselineForm({ workerCode }: { workerCode: string }) {
  const { state, dispatch } = useApp()
  const existing = managementOf(state).healthBaselines?.find(row => row.pekerjaKode === workerCode)
  const [date, setDate] = useState(existing?.tanggalPemeriksaan ?? "")
  const [expiry, setExpiry] = useState(existing?.berlakuSampai ?? "")
  const [status, setStatus] = useState<WorkHealthStatus>(existing?.status ?? "PERLU_TINJAU")
  const [restriction, setRestriction] = useState(existing?.pembatasan ?? "")
  const [source, setSource] = useState(existing?.sumber ?? "")
  function save(event: FormEvent) {
    event.preventDefault()
    const input: BaselineInput = { pekerjaKode: workerCode, tanggalPemeriksaan: date, berlakuSampai: expiry, status, pembatasan: restriction, sumber: source }
    dispatch({ type: "SIMPAN_BASELINE", input })
  }
  return <form onSubmit={save} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="baseline-date">Examination date</Label><Input id="baseline-date" type="date" value={date} onChange={event => setDate(event.target.value)} required /></div><div className="space-y-2"><Label htmlFor="baseline-expiry">Valid until</Label><Input id="baseline-expiry" type="date" value={expiry} onChange={event => setExpiry(event.target.value)} required /></div></div><fieldset className="space-y-3"><legend className="mb-3 text-sm font-medium">Work conclusion in the company document</legend>{statuses.map(value => <label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="baseline-status" checked={status === value} onChange={() => setStatus(value)} />{HEALTH_STATUS_LABEL[value]}</label>)}</fieldset><div className="space-y-2"><Label htmlFor="baseline-restriction">Work restrictions / follow-up from the document</Label><Input id="baseline-restriction" value={restriction} onChange={event => setRestriction(event.target.value)} maxLength={1000} required={status !== "TANPA_PEMBATASAN"} placeholder="Summary of the examiner's work guidance, without diagnosis details" /></div><div className="space-y-2"><Label htmlFor="baseline-source">Source / document number</Label><Input id="baseline-source" value={source} onChange={event => setSource(event.target.value)} required minLength={3} maxLength={300} placeholder="Example: company examination summary, document number" /></div><Button type="submit">Save company baseline</Button></form>
}

export function WorkerExaminations({ workerCode = "" }: { workerCode?: string }) {
  const { state, user } = useApp()
  const [selectedCode, setSelectedCode] = useState(workerCode)
  if (!user) return null
  if (user.role === "MANDOR") return null
  const management = managementOf(state)
  const workers = management.workers.filter(worker => !worker.diarsipkan)
  const worker = workers.find(row => row.kode === selectedCode) ?? workers[0]
  return <><section className="summon-panel p-6"><h2 className="text-lg font-semibold">{user.role === "HSE" ? "Examination summary & work restrictions" : "Company document completeness"}</h2>{!workers.length ? <p className="text-sm text-muted-foreground">Add worker data first.</p> : user.role === "PETUGAS_DATA" ? <div className="divide-y">{workers.map(row => <div key={row.kode} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><strong>{row.nama} · {row.kode}</strong><span>{management.healthBaselines?.some(baseline => baseline.pekerjaKode === row.kode) ? "Document summary recorded" : "HSE to complete"}</span></div>)}</div> : worker && <><div className="mb-6 space-y-2"><Label htmlFor="baseline-worker">Worker</Label><OptionSelect id="baseline-worker" value={worker.kode} onValueChange={setSelectedCode} options={workers.map(row=>({value:row.kode,label:`${row.nama} · ${row.kode}`}))} searchPlaceholder="Search worker name or ID…" /></div><BaselineForm key={worker.kode} workerCode={worker.kode} /></>}</section></>
}

"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { QrScanButton } from "@/components/qr-scan-button"
import { toast } from "sonner"
import { OptionSelect } from "@/components/ui/option-select"
import { WorkerBandStatus } from "@/components/worker-health-detail"
import { lingkupPekerja } from "@/lib/access"
import { canHandOverBand, canReturnBand, currentBandAllocations } from "@/lib/band-management"
import { hasConsent } from "@/lib/clinic"
import { BAND_UNITS } from "@/lib/config"
import { currentShift } from "@/lib/management-state"
import { bandPriority, releaseSuggested, suggestedAllocations } from "@/lib/band-priority"
import { useApp } from "@/lib/store"

/** TERMA Band cell in the worker directory: Klinik records consent, HSE assigns a free Band, otherwise the latest reading. */
export function WorkerBandCell({ code, date }: { code: string; date: string }) {
  const { state, user, dispatch } = useApp()
  const [picked, pick] = useState("")
  const shift = currentShift(state)
  const active = currentBandAllocations(state)
  const allocation = active.find(row => row.pekerjaKode === code)
  if ((user?.role === "KLINIK" || user?.role === "ADMIN") && !hasConsent(state, code, "BAND")) return <div>
    <Button size="sm" variant="outline" onClick={() => dispatch({ type: "PERSETUJUAN_MEDIS", pekerjaKode: code, jenis: "BAND", aktif: true })}>Record Band consent</Button>
    <p className="mt-1 text-xs text-muted-foreground">After the worker’s written consent</p>
  </div>
  const assignable = (user?.role === "HSE" || user?.role === "ADMIN") && shift && shift.tanggal === date && shift.status !== "CLOSED" && shift.workspace.pekerja.some(worker => worker.kode === code) && !allocation?.dipakaiPada
  if (!assignable) return <div>{allocation?.dipakaiPada && <p className="mb-1 text-xs text-muted-foreground">{allocation.bandId} in use</p>}<WorkerBandStatus code={code} date={date} />{(user?.role === "HSE" || user?.role === "ADMIN") && allocation?.dipakaiPada && releaseSuggested(state, code) && <p className="mt-1 text-xs text-success">Can be released: acclimatisation complete, green for 3 shifts</p>}</div>
  if (!hasConsent(state, code, "BAND")) return <p className="text-sm text-muted-foreground">Band consent from the Clinic required</p>
  const rank = bandPriority(state).find(row => row.kode === code)?.rank
  if (allocation) return <div><p className="text-sm">{allocation.bandId} assigned</p>{user?.role === "ADMIN" ? <><Button size="sm" disabled={!canHandOverBand(shift, user.role)} onClick={() => dispatch({ type: "SERAH_BAND", allocationId: allocation.id })}>Now worn</Button>{!canHandOverBand(shift, user.role) && <p className="mt-1 text-xs text-muted-foreground">Open today’s shift to start monitoring.</p>}</> : <p className="mt-1 text-xs text-muted-foreground">Awaiting foreman handover</p>}</div>
  const free = BAND_UNITS.filter(bandId => !active.some(row => row.bandId === bandId))
  if (!free.length) return <p className="text-sm text-muted-foreground">All Bands are assigned</p>
  const bandId = picked || free[0]
  return <div className="space-y-1"><p className="text-xs text-muted-foreground">Priority #{rank}</p><div className="flex items-center gap-2">
    <OptionSelect id={`band-${code}`} aria-label="Select Band unit" value={bandId} onValueChange={pick} options={free.map(id => ({ value: id, label: id }))} />
    <Button size="sm" variant="outline" onClick={() => dispatch({ type: "ATUR_BAND", bandId, pekerjaKode: code })}>Assign</Button>
  </div></div>
}

/** Applies the morning allocation: free units to the highest-priority workers without a Band. */
export function BandSuggestionButton() {
  const { state, user, dispatch } = useApp()
  const shift = currentShift(state)
  const suggestions = suggestedAllocations(state)
  if ((user?.role !== "HSE" && user?.role !== "ADMIN") || !shift || shift.status === "CLOSED" || !suggestions.length) return null
  return <Button size="sm" variant="outline" onClick={() => { for (const row of suggestions) dispatch({ type: "ATUR_BAND", bandId: row.bandId, pekerjaKode: row.pekerjaKode }) }}>Apply Band suggestions ({suggestions.length})</Button>
}

/** Foreman's Band handoff for their own crew, on the foreman home. */
export function BandHandoff() {
  const { state, user, dispatch } = useApp()
  const shift = currentShift(state)
  if (!user || (user.role !== "MANDOR" && user.role !== "ADMIN") || !shift) return null
  const workers = lingkupPekerja(user, shift.workspace.pekerja)
  const mine = currentBandAllocations(state).filter(row => workers.some(worker => worker.kode === row.pekerjaKode))
  // Scanning a Band's QR records the next step for it: handed over, or returned if it is being worn.
  const scanned = (value: string) => {
    const row = mine.find(item => item.bandId === value.toUpperCase())
    if (!row) { toast.error(`${value} is not assigned to your crew.`); return }
    dispatch(row.dipakaiPada ? { type: "KEMBALI_BAND", allocationId: row.id } : { type: "SERAH_BAND", allocationId: row.id })
  }
  return <section className="summon-panel mt-6 p-5" aria-labelledby="band-handoff-title">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="band-handoff-title" className="font-semibold">TERMA Band handover</h2>{mine.length > 0 && canHandOverBand(shift, user.role) && <QrScanButton label="Scan Band QR" onCode={scanned} />}</div>
    {!mine.length ? <p className="mt-2 text-sm text-muted-foreground">HSE has not assigned any Bands to your crew yet.</p>
      : <ul className="mt-3 divide-y">{mine.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
        <span><strong>{row.bandId}</strong> · {workers.find(worker => worker.kode === row.pekerjaKode)?.nama} · {row.dipakaiPada ? "in use" : "awaiting handover"}</span>
        {row.dipakaiPada
          ? <Button size="sm" variant="outline" disabled={!canReturnBand(shift, user.role)} onClick={() => dispatch({ type: "KEMBALI_BAND", allocationId: row.id })}>Returned & cleaned</Button>
          : <Button size="sm" disabled={!canHandOverBand(shift, user.role)} onClick={() => dispatch({ type: "SERAH_BAND", allocationId: row.id })}>Now worn</Button>}
      </li>)}</ul>}
    {!canHandOverBand(shift, user.role) && mine.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{user.role === "ADMIN" ? "Open today's shift to start Band monitoring." : "Handover is available once HSE issues the shift."}</p>}
  </section>
}

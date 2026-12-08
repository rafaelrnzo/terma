"use client"

import { OptionSelect } from "@/components/ui/option-select"
import { useState } from "react"
import { CameraIcon } from "@phosphor-icons/react/dist/csr/Camera"
import { IdentificationCardIcon } from "@phosphor-icons/react/dist/csr/IdentificationCard"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { Label } from "@/components/ui/label"
import { CameraEntry } from "./camera-entry"
import { CardEntry } from "./card-entry"
import type { Pekerja } from "@/lib/types"
import type { CheckinMethod } from "@/lib/kiosk-entry"

type EntryMode = "camera" | "card"
const modes = [{ value: "camera", title: "Via camera", description: "Open the camera & confirm your face", Icon: CameraIcon }, { value: "card", title: "Tap card", description: "Hold your card to the reader", Icon: IdentificationCardIcon }] satisfies { value: EntryMode; title: string; description: string; Icon: typeof CameraIcon }[]

export function KioskIdentity({ workers, checkedIn, fixedCode, onIdentified }: { workers: Pekerja[]; checkedIn: Set<string>; fixedCode?: string; onIdentified: (code: string, method: CheckinMethod) => void }) {
  const [mode, setMode] = useState<EntryMode>("camera")
  const [code, setCode] = useState("")
  const worker = workers.find(person => person.kode === (fixedCode ?? code) && !checkedIn.has(person.kode))
  // Workers who already checked in this shift stay listed (so nobody thinks they are missing) but cannot be picked again.
  const options = workers.toSorted((a, b) => Number(checkedIn.has(a.kode)) - Number(checkedIn.has(b.kode))).map(person => ({ value: person.kode, label: `${person.nama} · ${person.kode}${checkedIn.has(person.kode) ? " · checked in" : ""}`, keywords: person.kode, disabled: checkedIn.has(person.kode) }))
  const remaining = workers.filter(person => !checkedIn.has(person.kode)).length
  return <div className="kiosk-identity">
    <div className="kiosk-entry-modes" role="group" aria-label="Check-in method"><span className="kiosk-method-indicator" data-mode={mode} aria-hidden />{modes.map(item => <button key={item.value} type="button" aria-pressed={mode === item.value} onClick={() => setMode(item.value)}><span className="selectable-icon"><item.Icon className="icon-outline" /><item.Icon className="icon-fill" weight="fill" /></span><strong>{item.title}</strong><small>{item.description}</small></button>)}</div>
    {fixedCode ? <div className="kiosk-fixed-identity"><span>Session identity</span><strong>{worker?.nama ?? "Employee data not yet available"}</strong><small>{fixedCode} · signed-in account</small></div>
      : <div className="kiosk-worker-select"><Label htmlFor="kiosk-worker">{mode === "card" ? "Select worker card" : "Who is checking in?"} <span className="font-normal text-muted-foreground">· {remaining} of {workers.length} not checked in</span></Label><OptionSelect id="kiosk-worker" value={worker ? code : ""} onValueChange={setCode} options={options} placeholder={remaining ? "Select worker name / ID" : "All workers have checked in"} searchPlaceholder="Search worker name or ID…" /></div>}
    {mode === "camera" ? <CameraEntry name={worker?.nama} demoIdentity={!!fixedCode} onConfirm={method => { if (worker) onIdentified(worker.kode, method) }} /> : worker ? <CardEntry key={worker.kode} name={worker.nama} code={worker.kode} onConfirm={() => onIdentified(worker.kode, "TAP_KARTU")} /> : <div className="kiosk-identify-empty"><IdentificationCardIcon size={32} /><p>{fixedCode ? "This account is not linked to a shift participant yet." : "Select a worker card to start."}</p><span>Identity<ArrowRightIcon size={14} />Body condition<ArrowRightIcon size={14} />Check-in recorded</span></div>}
  </div>
}

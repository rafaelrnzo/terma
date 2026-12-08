"use client"

import { useState } from "react"
import { SignOutIcon } from "@phosphor-icons/react/dist/csr/SignOut"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { OptionSelect } from "@/components/ui/option-select"
import { currentShift } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import { ResetAttendanceButtons } from "./reset-attendance-buttons"

/** End-of-shift check-out: hours on site feed the daily heat dose, and late check-outs count as overtime. */
export function KioskCheckout() {
  const { state, user, dispatch } = useApp()
  const [code, setCode] = useState("")
  const shift = currentShift(state)
  const checkins = shift?.readiness?.checkins ?? []
  const open = state.pekerja.filter(worker => checkins.some(row => row.pekerjaKode === worker.kode && !row.pulang))
  const fixedCode = user?.role === "PEGAWAI" ? user.pekerjaKode : undefined
  const ownCheckin = checkins.find(row => row.pekerjaKode === fixedCode)
  const worker = open.find(row => row.kode === (fixedCode ?? code))
  return <div className="space-y-5">
    <div className="kiosk-step-heading"><p className="eyebrow">CHECK-OUT</p><h1>Done working for today?</h1><p>{fixedCode ? "Record the check-out time for the signed-in account." : "Select your name, then record your check-out time."}</p></div>
    {!open.length ? <p className="text-sm text-muted-foreground">{ownCheckin?.pulang ? "Your check-out is recorded. Use the reset button if you want to redo it." : "No workers need to check out right now."}</p> : <>
      {fixedCode ? <div className="kiosk-fixed-identity"><span>Session identity</span><strong>{worker?.nama}</strong><small>{fixedCode} · signed-in account</small></div>
        : <div className="kiosk-worker-select"><Label htmlFor="kiosk-checkout">Who is checking out? <span className="font-normal text-muted-foreground">· {open.length} not checked out yet</span></Label><OptionSelect id="kiosk-checkout" value={worker ? code : ""} onValueChange={setCode} options={open.map(row => ({ value: row.kode, label: `${row.nama} · ${row.kode}`, keywords: row.kode }))} placeholder="Select worker name / ID" searchPlaceholder="Search worker name or ID…" /></div>}
      <Button className="w-full" disabled={!worker} onClick={() => { if (worker) { dispatch({ type: "CATAT_PULANG", pekerjaKode: worker.kode }); setCode("") } }}><SignOutIcon />{worker ? `Check out ${worker.nama}` : "Select a worker name"}</Button>
    </>}
    {fixedCode && ownCheckin && <ResetAttendanceButtons workerCode={fixedCode} hasDeparture={!!ownCheckin.pulang} />}
  </div>
}

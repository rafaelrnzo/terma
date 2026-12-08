"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle"
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft"
import { Button } from "@/components/ui/button"
import { Wordmark } from "@/components/wordmark"
import { KioskIdentity } from "@/components/kiosk/kiosk-identity"
import { KioskCheckout } from "@/components/kiosk/kiosk-checkout"
import { KioskQuestions } from "@/components/kiosk/kiosk-questions"
import { ResetAttendanceButtons } from "@/components/kiosk/reset-attendance-buttons"
import { hariIni } from "@/lib/config"
import { currentShift } from "@/lib/management-state"
import { CHECKIN_METHOD_LABEL, type CheckinMethod } from "@/lib/kiosk-entry"
import type { BodyCondition, BodyComplaint } from "@/lib/worker-readiness"
import { RiskBadge } from "@/components/status"
import { rencanaAktif, useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"

function KioskSession({ onCheckout }: { onCheckout: () => void }) {
  const { state, user, dispatch } = useApp()
  const shift = currentShift(state)
  const fixedCode = user?.role === "PEGAWAI" ? user.pekerjaKode : undefined
  const [identification, setIdentification] = useState<{ code: string; method: CheckinMethod } | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [consent, setConsent] = useState(false)
  const worker = state.pekerja.find(row => row.kode === identification?.code)
  const saved = shift?.readiness?.checkins.find(row => row.pekerjaKode === worker?.kode)
  const ownCheckin = fixedCode && shift?.readiness?.checkins.find(row => row.pekerjaKode === fixedCode)
  const success = submitted && saved && state.notice?.tipe !== "error"
  const previousConsent = state.management?.shifts.some(row=>row.readiness?.checkins.some(checkin=>checkin.pekerjaKode===worker?.kode && checkin.persetujuan))
  const ownPlan = rencanaAktif(state).find(plan=>plan.pekerjaKode===worker?.kode)
  useEffect(()=>{ if (!success) return; const timer=setTimeout(()=>{setIdentification(null);setSubmitted(false);setConsent(false)},4000); return ()=>clearTimeout(timer) },[success])
  const step = success ? 2 : worker ? 1 : 0
  function reset() { setIdentification(null); setSubmitted(false); setConsent(false) }
  function submit(condition: BodyCondition, complaints: BodyComplaint[]) {
    if (!identification) return
    dispatch({ type: "CATAT_CHECKIN", pekerjaKode: identification.code, kondisi: condition, keluhan: complaints, metode: identification.method, persetujuan: consent || previousConsent })
    setSubmitted(true)
  }
  if (!shift) return null
  return <>
    <div className="kiosk-shift-label"><span className="status-dot" /><span>{shift.nama}</span><span>{tanggalLabel(shift.tanggal)}</span></div>
    <ol className="kiosk-progress" aria-label="Check-in steps">{["Identity", "Body condition", "Done"].map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} data-done={step > index}><span>{step > index ? <CheckIcon size={13} /> : index + 1}</span>{label}</li>)}</ol>
    {success ? <div role="status" className="kiosk-success" data-risk={ownPlan?.riskColour}><CheckCircleIcon size={56} weight="fill" /><h1>Check-in recorded, {worker?.nama}.</h1>{ownPlan?.riskColour && <RiskBadge colour={ownPlan.riskColour} />}<p>{saved.kondisi === "BAIK" ? "Thank you. Follow the work schedule and your foreman's instructions." : "Your answer has been sent to the Clinic inbox. Report your complaints directly to the Clinic staff."}</p><div className="kiosk-receipt"><span>{saved.metode ? CHECKIN_METHOD_LABEL[saved.metode] : "Worker check-in"}</span><strong>{new Date(saved.waktu).toLocaleString("en-GB")}</strong><small>Attendance and initial condition answer saved.</small></div><Button className="w-full" onClick={fixedCode ? onCheckout : reset}>{fixedCode ? "Continue to check-out" : "Next worker"}</Button>{fixedCode && <ResetAttendanceButtons workerCode={fixedCode} hasDeparture={false} />}</div> : fixedCode && ownCheckin ? <div role="status" className="kiosk-success"><CheckCircleIcon size={48} weight="fill" /><h1>Raya’s check-in is already recorded.</h1><div className="kiosk-receipt"><span>{ownCheckin.metode ? CHECKIN_METHOD_LABEL[ownCheckin.metode] : "Worker check-in"}</span><strong>{new Date(ownCheckin.waktu).toLocaleString("en-GB")}</strong><small>{ownCheckin.pulang ? `Check-out recorded ${new Date(ownCheckin.pulang).toLocaleString("en-GB")}` : "Ready to record check-out time after work."}</small></div>{!ownCheckin.pulang && <Button className="w-full" onClick={onCheckout}>Record check-out</Button>}<ResetAttendanceButtons workerCode={fixedCode} hasDeparture={!!ownCheckin.pulang} /></div> : worker && identification && !consent && !previousConsent ? <div className="space-y-5"><h1 className="text-2xl font-semibold">Check-in consent</h1><ul className="space-y-1 text-sm"><li>Answers are read only by the Clinic.</li><li>Not used to assess performance or wages.</li></ul><Button className="w-full" onClick={()=>setConsent(true)}>I agree & continue</Button><Button variant="ghost" onClick={reset}>Back</Button></div> : worker && identification ? <>
      <div className="kiosk-step-heading"><p className="eyebrow">{CHECKIN_METHOD_LABEL[identification.method]}</p><h1>How is your body feeling, {worker.nama}?</h1><p>Choose what you feel right now. One answer before starting work.</p></div>
      <KioskQuestions onSave={submit} onBack={reset} />
      {submitted && state.notice?.tipe === "error" && <p role="alert" className="mt-4 text-sm text-destructive">{state.notice.pesan}</p>}
    </> : <><div className="kiosk-step-heading"><p className="eyebrow">PRE-WORK CHECK-IN</p><h1>Easy check-in, choose your method.</h1><p>{fixedCode ? "Raya is recognised from the signed-in account. Open the camera or try the simulated card tap, then fill in your body condition." : "Via camera or card tap. Then fill in your body condition."}</p></div><KioskIdentity workers={state.pekerja} checkedIn={new Set(shift?.readiness?.checkins.map(row => row.pekerjaKode) ?? [])} fixedCode={fixedCode} onIdentified={(code, method) => { setIdentification({ code, method }); setSubmitted(false) }} /></>}
  </>
}

export default function KioskPage() {
  const { state, user, ready } = useApp()
  const [mode, setMode] = useState<"masuk" | "pulang">("masuk")
  const shift = currentShift(state)
  const locked = !shift?.readiness || shift.status === "CLOSED" || shift.tanggal > hariIni() || (user?.role === "PEGAWAI" && shift.tanggal !== hariIni())
  return <main className="kiosk-page"><header><Wordmark /><span>WORKER ATTENDANCE</span></header><div className="kiosk-card summon-panel">
    {!ready ? <p role="status">Loading shift…</p> : !user ? <div className="kiosk-locked"><h1>Sign in to check in</h1><p>Use Raya’s account so the identity is filled in automatically.</p><Button asChild><Link href="/">Go to sign-in page</Link></Button></div> : locked ? <div className="kiosk-locked"><h1>Attendance not open yet</h1><p>Staff open this date’s shift before check-in. Attendance stays available after the plan is approved, until the shift is closed.</p><Button asChild variant="outline"><Link href="/ringkasan"><ArrowLeftIcon />Back to workspace</Link></Button></div> : <><div className="mb-5 flex gap-2" role="group" aria-label="Attendance type">{(["masuk", "pulang"] as const).map(value => <Button key={value} size="sm" variant={mode === value ? "default" : "outline"} aria-pressed={mode === value} onClick={() => setMode(value)}>{value === "masuk" ? "Check in" : "Check out"}</Button>)}</div>{mode === "masuk" ? <KioskSession key={shift.id} onCheckout={() => setMode("pulang")} /> : <KioskCheckout />}</>}
  </div><footer>TERMA · Initial condition check-in<Link href="/ringkasan">Back to staff area</Link></footer></main>
}

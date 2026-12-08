"use client"

import Link from "next/link"
import { CameraIcon } from "@phosphor-icons/react/dist/csr/Camera"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { PageHeader } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { hariIni } from "@/lib/config"
import { currentShift } from "@/lib/management-state"
import { useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"
import { ResetAttendanceButtons } from "@/components/kiosk/reset-attendance-buttons"

export default function EmployeeAttendancePage() {
  const { state, user, ready } = useApp()
  if (!ready || !user || user.role !== "PEGAWAI") return null

  const worker = state.pekerja.find(row => row.kode === user.pekerjaKode)
  const shift = currentShift(state)
  const checkin = shift?.readiness?.checkins.find(row => row.pekerjaKode === user.pekerjaKode)
  const open = !!worker && !!shift?.readiness && shift.tanggal === hariIni() && shift.status !== "CLOSED"

  return <div className="mx-auto max-w-2xl space-y-6">
    <PageHeader title="My attendance" summary={worker ? `${worker.nama} · ${worker.kode}` : "Employee account"} />
    {!worker ? <section className="summon-panel p-6"><h2 className="font-semibold">Worker data not available yet</h2><p className="mt-2 text-sm text-muted-foreground">Ask an admin to add the worker linked to this account.</p></section>
      : !open ? <section className="summon-panel p-6"><h2 className="font-semibold">Attendance not open yet</h2><p className="mt-2 text-sm text-muted-foreground">{shift ? `Active shift ${shift.nama} is dated ${tanggalLabel(shift.tanggal)}.` : "No active shift yet."} Ask HSE or an admin to set up today’s shift.</p></section>
      : <section className="summon-panel space-y-5 p-6">
        <div><h2 className="font-heading text-xl font-semibold">{checkin ? "Raya's attendance" : "Ready to check in, Raya?"}</h2><p className="mt-2 text-sm text-muted-foreground">{shift.nama} · {tanggalLabel(shift.tanggal)}</p></div>
        {checkin && <p role="status" className="text-sm">Check-in recorded at <strong>{new Date(checkin.waktu).toLocaleTimeString("en-GB")}</strong>{checkin.pulang ? `, check-out at ${new Date(checkin.pulang).toLocaleTimeString("en-GB")}.` : "."}</p>}
        {!checkin?.pulang && <Button asChild><Link href="/kiosk"><CameraIcon />{checkin ? "Record check-out" : "Check in via camera or card"}<ArrowRightIcon /></Link></Button>}
        {checkin && <div className="attendance-reset-panel"><p>Want to redo the attendance flow? Resetting check-out keeps the check-in time. Resetting check-in also clears the initial condition entry for this shift.</p><ResetAttendanceButtons workerCode={worker.kode} hasDeparture={!!checkin.pulang} /></div>}
        <p className="text-xs text-muted-foreground">The camera shows a preview. Card tap is simulated; identity follows Raya’s signed-in account.</p>
      </section>}
  </div>
}

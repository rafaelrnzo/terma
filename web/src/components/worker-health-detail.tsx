"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat"
import { Button } from "@/components/ui/button"
import { BASELINE_LABEL, BASELINE_VALIDITY_LABEL, CONDITION_LABEL, workerHealthHistory, type WorkerHealthRow } from "@/lib/worker-health"
import { managementOf } from "@/lib/management-state"
import { bodyMonitoring } from "@/lib/body-monitoring"
import { useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"
import { WaterVisitLog } from "@/components/water-visit-log"

const WorkerBodyMonitor = dynamic(() => import("@/components/worker-body-monitor"), { loading: () => <div className="rounded-xl border p-5" role="status"><h3 className="font-semibold">Body signal map</h3><div className="mt-4 grid grid-cols-2 gap-4"><div className="skeleton-value h-80" /><div className="space-y-3">{Array.from({length:5},(_,i)=><div key={i} className="skeleton-value h-12" />)}</div></div></div> })

export function WorkerHealthDetail({ row, date }: { row: WorkerHealthRow; date: string }) {
  const { user } = useApp()
  if (!user || !["ADMIN", "HSE", "KLINIK"].includes(user.role) || !row.health) return null
  return <Button asChild size="sm" variant="outline" aria-label={`Monitor health of ${row.worker.nama}`}><Link href={`/pemantauan/${encodeURIComponent(row.worker.kode)}?tanggal=${encodeURIComponent(date)}`}><HeartbeatIcon aria-hidden />Monitor</Link></Button>
}

/** Latest TERMA Band reading for the directory row; same model and privacy as the Monitor page (values only for Klinik). */
export function WorkerBandStatus({ code, date }: { code: string; date: string }) {
  const { state, user } = useApp()
  const band = user ? bodyMonitoring(state, user, code, date)?.signals.find(signal => signal.key === "band") : undefined
  if (!band) return null
  return <div>
    <p className={band.tone === "attention" ? "text-status-tinjau" : band.tone === "unknown" ? "text-muted-foreground" : undefined}>{band.value}</p>
    <p className="mt-1 text-xs text-muted-foreground">{band.observedAt ? `${new Date(band.observedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} · ${band.source}` : band.source}</p>
  </div>
}

export function WorkerHealthContent({ row, date }: { row: WorkerHealthRow; date: string }) {
  const { state, user } = useApp()
  if (!user || !["ADMIN", "HSE", "KLINIK"].includes(user.role) || !row.health) return null
  const { baseline, checkin, review } = row.health
  const history = workerHealthHistory(managementOf(state), user, row.worker.kode)
  return <div className="worker-health-content">
        <WorkerBodyMonitor code={row.worker.kode} date={date} />
        <WaterVisitLog code={row.worker.kode} date={date} />
        <div className="health-evidence-grid"><section className="summon-panel space-y-3 p-6" aria-label="Examination baseline">
          <h3 className="font-semibold">Examination baseline</h3>
          <p>{BASELINE_VALIDITY_LABEL[row.validity]}</p>
          {baseline && <><p className="font-medium">{BASELINE_LABEL[baseline.status]}</p><p className="text-muted-foreground">Examined {tanggalLabel(baseline.tanggalPemeriksaan)} · valid until {tanggalLabel(baseline.berlakuSampai)}</p><p className="break-words">{baseline.pembatasan || "No restrictions recorded in the document."}</p><p className="break-words text-xs text-muted-foreground">Source: {baseline.sumber}</p></>}
          <Button asChild variant="outline" size="sm"><Link href={`/impor?tab=pemeriksaan&pekerja=${encodeURIComponent(row.worker.kode)}`}>Manage worker baseline</Link></Button>
        </section>
        <section className="summon-panel space-y-3 p-6" aria-label="Condition and follow-up">
          <h3 className="font-semibold">Check-in & follow-up</h3>
          <p>{checkin ? CONDITION_LABEL[checkin.kondisi] : row.checkedIn ? "Check-in recorded. Condition answers are available to the Clinic only." : "No check-in on this date yet."}</p>
          {checkin && <><p>{checkin.keluhan.length ? checkin.keluhan.join(", ") : "No complaints selected."}</p><p className="text-xs text-muted-foreground">Reported by worker · {new Date(checkin.waktu).toLocaleString("en-GB")}</p></>}
          <p>{review ? review.hasil === "TUNDA_PENUGASAN" ? "Assignment postponed" : "Initial review recorded" : row.status === "DITINJAU" ? "Plan approved by HSE" : "Not yet reviewed by HSE"}</p>
          {review && <><p className="break-words">{review.catatan}</p><p className="text-xs text-muted-foreground">Recorded {new Date(review.waktu).toLocaleString("en-GB")}</p></>}
          {row.shift && <Button asChild variant="outline" size="sm"><Link href={`/shift/${encodeURIComponent(row.shift.id)}`}>Open shift & follow-up</Link></Button>}
        </section></div>
        <section className="summon-panel p-6" aria-label="Worker condition history"><h3 className="mb-2 font-semibold">Recent shift history</h3>{history.length ? <ol className="divide-y">{history.slice(0, 10).map(item => <li key={item.id} className="space-y-1 py-3"><Link className="font-medium text-primary underline underline-offset-4" href={`/shift/${encodeURIComponent(item.id)}`}>{tanggalLabel(item.tanggal)} · {item.nama}</Link><p>{item.checkin ? CONDITION_LABEL[item.checkin.kondisi] : item.checkedIn ? "Check-in recorded" : "Not checked in"}{item.checkin?.keluhan.length ? ` · ${item.checkin.keluhan.join(", ")}` : ""}</p><p className="text-xs text-muted-foreground">{item.review ? item.review.hasil === "TUNDA_PENUGASAN" ? "Assignment postponed" : "Reviewed by HSE" : item.approved ? "Plan approved by HSE" : "Plan needs review"}</p></li>)}</ol> : <p className="text-muted-foreground">No shift history yet.</p>}</section>
      </div>
}

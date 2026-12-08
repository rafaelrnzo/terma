"use client"

import Link from "next/link"
import { readinessProgress } from "@/lib/worker-readiness"
import { PrinterIcon as Printer } from "@phosphor-icons/react/dist/csr/Printer"
import { OriginBadge, QualityBadge, StatusChip } from "@/components/status"
import { Stat } from "@/components/stat"
import { ReportVisuals } from "@/components/report-visuals"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ATURAN_FIXTURE, JAM_SHIFT, LOKASI, ZONA } from "@/lib/config"
import { kualitasBacaan, rentangJam } from "@/lib/rules"
import { kandidatUntuk, rencanaAktif, rencanaTanggal, useApp } from "@/lib/store"
import type { ActionStatus } from "@/lib/types"
import { currentShift, shiftLabel } from "@/lib/management-state"
import { scopedWorkspace } from "@/lib/workspace"

const STATUSES: ActionStatus[] = ["RENCANA_TERSEDIA", "ADAPTASI_DIPERLUKAN", "TINJAU_HSE", "BATASI_ATAU_PINDAHKAN"]

export function ShiftReport() {
  const { state: workspace, user } = useApp()
  if (!user) return null
  const state = scopedWorkspace(workspace, user)
  const shift = currentShift(workspace)
  const readiness = readinessProgress(state)
  const aktif = rencanaAktif(state)
  const idsTanggal = new Set(rencanaTanggal(state).map((r) => r.id))
  const tindakanTanggal = state.tindakan.filter((t) => idsTanggal.has(t.rencanaId))
  const digantikanIds = new Set(rencanaTanggal(state).filter((r) => r.digantikan).map((r) => r.id))
  const dibatalkan = tindakanTanggal.filter((t) => digantikanIds.has(t.rencanaId))
  const jatuhTempo = tindakanTanggal.filter((t) => !digantikanIds.has(t.rencanaId))
  const dilaporkan = jatuhTempo.filter((t) => ["TINDAKAN_DILAPORKAN", "TERVERIFIKASI", "BELUM_SELESAI"].includes(t.status))
  const terverifikasi = jatuhTempo.filter((t) => t.status === "TERVERIFIKASI")
  const kosongUkur = ZONA.flatMap((z) =>
    JAM_SHIFT
      .map((h) => ({ z, h, q: kualitasBacaan(z.kode, state.tanggal, h, state.bacaan, state.prakiraan).kualitas }))
      .filter((x) => x.q !== "TERUKUR" && x.q !== "REPLAY"),
  )
  const belumKonfirmasi = state.pekerja.filter((p) => kandidatUntuk(state, p).pemicu && !state.konfirmasi.some((k) => k.pekerjaKode === p.kode))


  return (
    <>

      {shift && <p className="mb-5 rounded-md border p-4 text-sm">{shift.nama} · {shiftLabel(shift.status)}{shift.status === "CLOSED" ? ` · Closed by ${shift.ditutupOleh}, ${new Date(shift.ditutupPada!).toLocaleString("en-GB")}` : " · Interim report, shift not closed yet"}</p>}
      {readiness.required && <div className="mb-5 rounded-md border bg-card p-4 text-sm"><p>Initial check-in: {readiness.checked}/{readiness.total} {readiness.total === 1 ? "participant" : "participants"}.</p><Link href="/monitoring?tab=absensi" className="panel-link no-print mt-2">View initial condition records for your role</Link></div>}
      <div data-guide="report" className="no-print mb-6">
        <p className="mb-3 text-sm text-muted-foreground">Scope: {user.role === "MANDOR" ? `crew ${user.reguKode}` : "all crews"}</p>
        <Button variant="outline" onClick={() => window.print()}><Printer /> Print report</Button>
      </div>


      <div className="space-y-6">
        <Card className="accent-summary report-summary border-0 bg-[image:var(--panel-accent)]">
          <CardHeader>
            <CardTitle>TERMA shift report · {LOKASI}</CardTitle>
            <CardDescription>
              Plan date {state.tanggal} · rules {ATURAN_FIXTURE.versi}{ATURAN_FIXTURE.isFixture ? " (fixture)" : ""}.
              Printed {new Date().toLocaleString("en-GB")}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {STATUSES.map((s) => (
              <div key={s} className="border-t pt-4">
                <StatusChip status={s} />
                <div className="mt-2 text-2xl font-semibold tabular-nums">{aktif.filter((r) => r.status === s).length}</div>
                <div className="text-xs text-muted-foreground">of {aktif.length} active {aktif.length === 1 ? "plan" : "plans"}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <ReportVisuals state={state} plans={aktif} actions={jatuhTempo} />

        <Card>
          <CardHeader>
            <CardTitle>Follow-up</CardTitle>
            <CardDescription>Message read ≠ action completed.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label={`Reported, of ${jatuhTempo.length} due ${jatuhTempo.length === 1 ? "action" : "actions"}`} value={`${dilaporkan.length} / ${jatuhTempo.length}`} />
              <Stat label={`Verified, of ${jatuhTempo.length} due ${jatuhTempo.length === 1 ? "action" : "actions"}`} value={`${terverifikasi.length} / ${jatuhTempo.length}`} />
              <Stat label="Cancelled due to plan changes" value={dibatalkan.length} />
              <Stat label="Failed messages (not delivered)" value={state.pengiriman.filter((p) => p.status === "GAGAL").length} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data gaps</CardTitle>
            <CardDescription>Missing data is flagged.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            <Gap judul={`Intervals without a valid WBGT reading (${kosongUkur.length})`}>
              {kosongUkur.length === 0 ? "None." : ZONA.map((z) => {
                const xs = kosongUkur.filter((k) => k.z.kode === z.kode)
                return xs.length ? <div key={z.kode}>{z.nama}: {xs.map((x) => `${rentangJam(x.h)} (${x.q.replace(/_/g, " ")})`).join(", ")}</div> : null
              })}
            </Gap>
            <Gap judul={`Adaptation candidates not yet confirmed by HSE (${belumKonfirmasi.length})`}>
              {belumKonfirmasi.length ? belumKonfirmasi.map((p) => `${p.nama}: ${kandidatUntuk(state, p).keterangan}`).join(" · ") : "None."}
            </Gap>
            <Gap judul="Intervals without a rule-compliant allocation">
              {aktif.flatMap((r) => r.intervals.filter((i) => i.barisNab === null && (i.kualitas === "TERUKUR" || i.kualitas === "REPLAY")).map((i) => `${state.pekerja.find((p) => p.kode === r.pekerjaKode)?.nama} ${rentangJam(i.jamMulai)}`)).join(", ") || "None."}
            </Gap>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Plan versions</CardTitle>
            <CardDescription>Changes after approval need re-approval.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="no-print mb-3 text-xs text-muted-foreground xl:hidden">Scroll the table sideways to see all columns.</p>
            <Table className="min-w-[1000px] print:min-w-0" aria-label="Plan versions, scroll to see all columns">
              <TableHeader>
                <TableRow>
                  <TableHead>Version</TableHead>
                  <TableHead>Worker</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data quality</TableHead>
                  <TableHead className="text-right">Daily limit</TableHead>
                  <TableHead className="text-right">Plan</TableHead>
                  <TableHead>Approval</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rencanaTanggal(state).length === 0 && <TableRow><TableCell colSpan={7} className="py-6 whitespace-normal text-muted-foreground">No plan versions for this date yet.</TableCell></TableRow>}
                {rencanaTanggal(state).sort((a, b) => a.id.localeCompare(b.id)).map((r) => (
                  <TableRow key={r.id} className={r.digantikan ? "text-muted-foreground" : undefined}>
                    <TableCell className="font-mono text-xs">{r.id}{r.digantikan && " (superseded)"}</TableCell>
                    <TableCell>{state.pekerja.find((p) => p.kode === r.pekerjaKode)?.nama}</TableCell>
                    <TableCell className="min-w-52"><StatusChip status={r.status} className="whitespace-nowrap" /></TableCell>
                    <TableCell className="min-w-36"><QualityBadge kualitas={r.kualitas} /></TableCell>
                    <TableCell className="text-right tabular-nums">{r.batasHarianMenit} min</TableCell>
                    <TableCell className="text-right tabular-nums">{r.totalKerjaMenit} min</TableCell>
                    <TableCell className="text-xs">{r.disetujuiOleh ?? "not yet"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data sources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[...new Set(state.bacaan.filter((b) => b.tanggal === state.tanggal).map((b) => b.zonaKode))].map((z) => {
              const b = state.bacaan.filter((x) => x.zonaKode === z && x.tanggal === state.tanggal)
              return (
                <div key={z} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{ZONA.find((x) => x.kode === z)?.nama}</span>: {b.length} {b.length === 1 ? "reading" : "readings"}, device {[...new Set(b.map((x) => x.idAlat))].join(", ")}
                  {[...new Set(b.map((x) => x.origin))].map((o) => <OriginBadge key={o} origin={o} />)}
                </div>
              )
            })}
            <div>BMKG forecast: {state.prakiraan.filter((p) => p.tanggal === state.tanggal).length} periods for this date, original intervals kept. Context only, not used for readiness status.</div>
            <div>Rules: {ATURAN_FIXTURE.sumber}.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audit trail ({state.audit.length})</CardTitle>
            <CardDescription>Data sync, confirmations, rule versions, approvals, instructions, actions, verifications, and access denials.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="no-print mb-3 text-xs text-muted-foreground lg:hidden">Scroll the table sideways to read actor, action, and detail.</p>
            <Table className="min-w-[760px] print:min-w-0" aria-label="Audit trail, scroll to see all columns">
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.audit.length === 0 && <TableRow><TableCell colSpan={4} className="py-6 whitespace-normal text-muted-foreground">{user.role === "MANDOR" ? "The cross-crew audit trail is only available to HSE or data officers." : "Data, approval, and verification activity will be recorded here."}</TableCell></TableRow>}
                {state.audit.map((a, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{new Date(a.waktu).toLocaleTimeString("en-GB")}</TableCell>
                    <TableCell className="text-xs">{a.aktor}</TableCell>
                    <TableCell className={`font-mono text-xs ${a.aksi === "AKSES_DITOLAK" ? "text-destructive" : ""}`}>{a.aksi}</TableCell>
                    <TableCell className="min-w-80 whitespace-normal text-xs print:min-w-0">{a.detail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Claim limits</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Action status is not a statement of health, freedom from risk, or medical clearance to work. Administrative compliance does not
            automatically mean workers are protected. Reported or verified durations are not physiological measurements. MCU, diagnoses, kidney scores,
            drink deficit, and wearable core temperature do not affect decisions.{ATURAN_FIXTURE.isFixture && " The NAB (threshold limit) table in use has not been approved as an operational rule."}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function Gap({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <h3 className="mb-2 font-medium">{judul}</h3>
      <div className="max-w-prose leading-relaxed text-muted-foreground">{children}</div>
    </div>
  )
}

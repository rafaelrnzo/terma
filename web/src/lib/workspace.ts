import { currentShift } from "./management-state"
import { lingkupPekerja } from "./access"
import { pageAllowedFor } from "./navigation"
import { workflow } from "./workflow"
import type { AppState } from "./store"
import type { User } from "./types"

export const SURFACES = [
  { href: "/monitoring?tab=absensi", label: "Attendance & initial condition", detail: "Attendance coverage; body-condition answers are for the Clinic only" },
  { href: "/impor?tab=pemeriksaan", label: "Company health baseline", detail: "Examination summaries and work restrictions for HSE review" },
  { href: "/forecasting", label: "Forecasting · forecast map", detail: "Weather, temperature and humidity forecast per period for shift preparation" },
  { href: "/monitoring", label: "Shift monitoring", detail: "WBGT map per zone, reading quality, and crew progress" },
  { href: "/monitoring?tab=analitik", label: "Shift analytics", detail: "Heat, acclimatisation charts and a data summary for the selected shift" },
  { href: "/perangkat", label: "IoT devices", detail: "TERMA Station, RFID smart water station, TERMA Band BLE" },
  { href: "/laporan/bulanan", label: "Monthly summary", detail: "Accumulated verified duration per worker" },
  { href: "/", label: "About TERMA", detail: "App introduction and the HSE–foreman flow" },
  { href: "/ringkasan", label: "Work shifts", detail: "Create drafts, choose participants, continue shifts, and view closing results" },
  { href: "/impor", label: "Worker data", detail: "Add, edit, delete, and archive workers and initial assignments" },
  { href: "/rencana?tab=adaptasi", label: "Worker acclimatisation", detail: "Attendance history and HSE confirmation" },
  { href: "/pengukuran", label: "WBGT measurements", detail: "Heat readings per zone and hour" },
  { href: "/rencana", label: "Work plans", detail: "Exposure limits, assignments, and approval" },
  { href: "/instruksi", label: "Foreman instructions", detail: "Plan sharing and acknowledgement per crew" },
  { href: "/tindakan", label: "Actions & verification", detail: "Execution, foreman reports, and HSE checks" },
  { href: "/laporan", label: "Reports & audit", detail: "Shift summaries and activity trail" },
]

export const STEP_OUTCOMES: Record<string, string> = {
  "/impor": "Identities, assignments, and attendance ready for review.",
  "/paparan": "Acclimatisation profiles confirmed for plan calculation.",
  "/pengukuran": "Reading sources per zone and interval are traceable.",
  "/rencana": "Plan version approved by HSE before sharing.",
  "/instruksi": "Foreman acknowledges receipt of the correct plan version.",
  "/tindakan": "Actual duration reported by the foreman and checked by HSE.",
  "/laporan": "Administrative summary including its data gaps.",
}

export function searchWorkspace(s: AppState, user: User, query: string) {
  const terms = query.toLocaleLowerCase("en-GB").trim().split(/\s+/).filter(Boolean)
  const matches = (text: string) => terms.every(t => text.toLocaleLowerCase("en-GB").includes(t))
  return [
    ...SURFACES.filter(p => pageAllowedFor(user,p.href.includes("tab=absensi") ? "/absensi" : p.href.split("?")[0]) && matches(p.label + " " + p.detail)).map(p => ({ ...p, kind: "Page" })),
    ...lingkupPekerja(user, s.pekerja).filter(p => matches(`${p.nama} ${p.kode} ${p.reguKode}`)).map(p => ({ href: `/pekerja/${p.kode}`, label: p.nama, detail: `${p.kode} · Crew ${p.reguKode}`, kind: "Worker" })),
  ]
}

export function attentionItems(s: AppState, user: User) {
  return workflow(s, user).filter(step => step.no !== "7" && !step.selesai && (user.role === "ADMIN" || step.peran.includes(user.role)))
}

export function tanggalLabel(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value + "T00:00:00Z"))
}

/** Read scope for summary/detail surfaces; the original shared demo is never mutated. */
export function scopedWorkspace(workspace: AppState, user: User): AppState {
  const shift = currentShift(workspace)
  const participantIds = shift ? new Set(shift.workspace.pekerja.map(worker=>worker.kode)) : null
  const s = shift && participantIds ? {
    ...workspace, pekerja: shift.workspace.pekerja,
    penugasan: workspace.penugasan.filter(row=>participantIds.has(row.pekerjaKode)),
    kehadiran: workspace.kehadiran.filter(row=>participantIds.has(row.pekerjaKode)),
    konfirmasi: workspace.konfirmasi.filter(row=>participantIds.has(row.pekerjaKode)),
    rencana: workspace.rencana.filter(row=>participantIds.has(row.pekerjaKode)),
    tindakan: workspace.tindakan.filter(row=>participantIds.has(row.pekerjaKode)),
  } : workspace
  if (user.role !== "MANDOR") return s
  const pekerja = lingkupPekerja(user, s.pekerja)
  const ids = new Set(pekerja.map(p => p.kode))
  return {
    ...s, pekerja,
    kehadiran: s.kehadiran.filter(x => ids.has(x.pekerjaKode)),
    penugasan: s.penugasan.filter(x => ids.has(x.pekerjaKode)),
    konfirmasi: s.konfirmasi.filter(x => ids.has(x.pekerjaKode)),
    rencana: s.rencana.filter(x => ids.has(x.pekerjaKode)),
    tindakan: s.tindakan.filter(x => ids.has(x.pekerjaKode)),
    pengiriman: s.pengiriman.filter(x => x.reguKode === user.reguKode),
    // Import/audit records can contain cross-crew details; their complete view belongs to HSE/data roles.
    imporLog: [], audit: [],
  }
}

import { calculatePaperPlan } from "./paper-rules"
import { clinicOf, CONSENT_KINDS, type MedicalProfile, type WorkerConsent } from "./clinic"
import { JAM_SHIFT, ZONA } from "./config"
import { checkpointShift, currentShift, managementOf } from "./management-state"
import type { ShiftRecord } from "./management-types"
import { kandidatUntuk, recompute } from "./store-plans"
import type { AppState, Action } from "./store-state"
import { aktor, audit, notice, now } from "./store-utils"
import type { Kehadiran, Pekerja, PengukuranWBGT, Rencana } from "./types"
import type { WorkerCheckin } from "./worker-readiness"

/** Days of closed shifts behind today: enough for the clinic's 30-day dose threshold (Sundays off). */
export const HISTORY_DAYS = 45
const ZONE_BASE: Record<string, number> = { COR_B: 29.4, BEK_A: 28.8, GUDANG: 26.6 }
const HOUR_SHAPE: Record<number, number> = { 8: -1.7, 9: -1, 10: -0.3, 11: 0.4, 12: 0.8, 13: 0.9, 14: 0.5, 15: -0.2 }
// Reference MCU summaries from the company clinic; every variant adds at least one P point once consented.
const MCU_VARIANTS: Omit<MedicalProfile, "pekerjaKode" | "waktu" | "catatan">[] = [
  { hipertensi: true, diabetes: false, jantung: false, riwayatPanas: false, obatBerisiko: false, tinggiCm: 168, beratKg: 74, tanggalLahir: "1982-04-12" },
  { hipertensi: false, diabetes: false, jantung: false, riwayatPanas: true, obatBerisiko: false, tinggiCm: 171, beratKg: 66, tanggalLahir: "1990-09-03" },
  { hipertensi: false, diabetes: false, jantung: false, riwayatPanas: false, obatBerisiko: false, tinggiCm: 165, beratKg: 86, tanggalLahir: "1987-01-21" },
  { hipertensi: true, diabetes: true, jantung: false, riwayatPanas: false, obatBerisiko: true, tinggiCm: 170, beratKg: 79, tanggalLahir: "1976-06-30" },
  { hipertensi: false, diabetes: true, jantung: false, riwayatPanas: false, obatBerisiko: false, tinggiCm: 174, beratKg: 72, tanggalLahir: "1985-11-08" },
  { hipertensi: false, diabetes: false, jantung: false, riwayatPanas: false, obatBerisiko: true, tinggiCm: 162, beratKg: 58, tanggalLahir: "1994-02-17" },
]

const shiftDate = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
const wib = (date: string, hour: number, minute: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+07:00`).toISOString()
/** Small deterministic number in [0, 1) so re-running gives the same history. */
function noise(...parts: (string | number)[]) {
  let h = 2166136261
  for (const c of parts.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

/** One Station hour per zone for the shift hours of `date`, recorded inside the hour it covers. */
export function stationReadings(date: string): PengukuranWBGT[] {
  const day = (noise(date) - 0.5) * 0.8
  return ZONA.flatMap(zone => JAM_SHIFT.map(hour => ({
    zonaKode: zone.kode, tanggal: date, jamMulai: hour,
    isbb: Math.round(((ZONE_BASE[zone.kode] ?? 28) + HOUR_SHAPE[hour] + day + (noise(date, zone.kode, hour) - 0.5) * 0.4) * 10) / 10,
    idAlat: `STATION-${zone.kode}`, pencatat: "TERMA Station", kalibrasi: "Monthly field calibration", origin: "AKTUAL" as const,
    waktuCatat: wib(date, hour, 55),
  })))
}

function pastShift(s: AppState, date: string, workers: Pekerja[], attendance: Kehadiran[], by: string): ShiftRecord {
  const present = workers.filter(worker => worker.tanggalMulai <= date)
  const penugasan = managementOf(s).assignments.filter(row => present.some(worker => worker.kode === row.pekerjaKode))
  const bacaan = stationReadings(date)
  const kehadiran = attendance.filter(row => row.tanggal < date && present.some(worker => worker.kode === row.pekerjaKode))
  const base: AppState = { ...s, tanggal: date, pekerja: present, penugasan, kehadiran, konfirmasi: [], bacaan, prakiraan: [], rencana: [], tindakan: [], pengiriman: [], management: { ...managementOf(s), shifts: [], activeId: null } }
  const rencana: Rencana[] = present.flatMap(worker => {
    const plan = calculatePaperPlan(base, worker)
    return plan ? [{ ...plan, id: `${worker.kode}-v1@${date}`, version: 1, sig: "", dibuat: wib(date, 6, 0), disetujuiOleh: by, waktuPersetujuan: wib(date, 6, 30) }] : []
  })
  const checkins: WorkerCheckin[] = present.map(worker => {
    const unwell = noise(date, worker.kode, "kondisi") < 0.06
    return { pekerjaKode: worker.kode, kondisi: unwell ? "KURANG_BUGAR" : "BAIK", keluhan: [], metode: "TAP_KARTU", persetujuan: true,
      waktu: wib(date, 7, 40 + Math.floor(noise(date, worker.kode) * 18)), pulang: wib(date, 17, Math.floor(noise(date, worker.kode, "pulang") * 45)) }
  })
  return {
    id: date, tanggal: date, nama: "Morning shift", status: "CLOSED", calculationVersion: "PDF_V0",
    dibuatOleh: by, dibuatPada: wib(date, 5, 30), diterbitkanPada: wib(date, 6, 45), ditutupPada: wib(date, 17, 50), ditutupOleh: by,
    readiness: { checkins, reviews: [], baselines: [] },
    workspace: { pekerja: present, penugasan, kehadiran: kehadiran.concat(present.map(worker => ({ pekerjaKode: worker.kode, tanggal: date, status: "HADIR", source: "TERMA card attendance" }))), konfirmasi: [], bacaan, prakiraan: [], rencana, rencanaDihitung: true, tindakan: [], pengiriman: [] },
  }
}

/**
 * Admin: bring the workspace to a running site's state. Grants every data-use consent, fills missing
 * MCU summaries, records Station hours for today, adds closed shift history and confirms new workers'
 * adaptation. Plans and P scores are then recomputed by the normal rules; nothing existing is overwritten.
 */
export function prepareOperationalData(start: AppState, run: (s: AppState, a: Action) => AppState): AppState {
  const user = aktor(start)
  if (user?.role !== "ADMIN") return notice(start, "error", "Only Admin can prepare operational data.")
  let s = start
  const workers = managementOf(s).workers.filter(worker => !worker.diarsipkan)
  if (!workers.length) return notice(s, "error", "No workers yet. Sync company data first.")
  // History first, so today's shift inherits attendance and the dose/adaptation rules see past shifts.
  const dates = Array.from({ length: HISTORY_DAYS }, (_, i) => shiftDate(s.tanggal, -(HISTORY_DAYS - i))).filter(date => new Date(`${date}T00:00:00Z`).getUTCDay() !== 0)
  const attendance: Kehadiran[] = dates.flatMap(date => workers.filter(worker => worker.tanggalMulai <= date).map(worker => ({ pekerjaKode: worker.kode, tanggal: date, status: "HADIR" as const, source: "TERMA card attendance" })))
  const m0 = managementOf(s)
  const clinic = clinicOf(s)
  const time = now()
  const consents: WorkerConsent[] = [...clinic.consents.filter(row => !workers.some(worker => worker.kode === row.pekerjaKode)), ...workers.flatMap(worker => CONSENT_KINDS.map(jenis => ({ pekerjaKode: worker.kode, jenis, aktif: true, waktu: time, oleh: user.id })))]
  const profiles = [...clinic.profiles, ...workers.filter(worker => !clinic.profiles.some(row => row.pekerjaKode === worker.kode)).map((worker, i) => ({ ...MCU_VARIANTS[i % MCU_VARIANTS.length], pekerjaKode: worker.kode, catatan: "Annual MCU summary from the company Clinic.", waktu: time }))]
  const history = dates.filter(date => !m0.shifts.some(shift => shift.tanggal === date)).map(date => pastShift({ ...s, management: { ...m0, clinic: { ...clinic, consents, profiles } } }, date, workers, attendance, user.nama))
  s = checkpointShift(s)
  s = { ...s, management: { ...managementOf(s), clinic: { ...clinic, consents, profiles }, shifts: [...history, ...managementOf(s).shifts].toSorted((a, b) => a.tanggal.localeCompare(b.tanggal)) } }
  if (!currentShift(s) || currentShift(s)!.tanggal !== s.tanggal) {
    s = run(s, { type: "BUAT_SHIFT", tanggal: s.tanggal, nama: "Morning shift", workerCodes: workers.map(worker => worker.kode) })
    if (s.notice?.tipe === "error") return s
  }
  if (currentShift(s)?.status === "CLOSED") return notice(s, "error", "Today's shift is already closed.")
  // Today's workspace: attendance history, Station hours (kept where a real reading exists), then plans.
  const known = new Set(s.kehadiran.map(row => `${row.pekerjaKode}:${row.tanggal}`))
  const readings = stationReadings(s.tanggal).filter(row => !s.bacaan.some(old => old.zonaKode === row.zonaKode && old.tanggal === row.tanggal && old.jamMulai === row.jamMulai))
  s = { ...s, kehadiran: [...s.kehadiran, ...attendance.filter(row => s.pekerja.some(worker => worker.kode === row.pekerjaKode) && !known.has(`${row.pekerjaKode}:${row.tanggal}`))], bacaan: [...s.bacaan, ...readings], rencanaDihitung: true }
  // Morning check-ins already in (Raya keeps her own kiosk check-in); two workers report for the Clinic inbox.
  const shift = currentShift(s)!
  const done = new Set(shift.readiness?.checkins.map(row => row.pekerjaKode))
  const arriving = s.pekerja.filter(worker => worker.kode !== "RAYA001" && !done.has(worker.kode))
  const morning: WorkerCheckin[] = arriving.map((worker, i) => ({ pekerjaKode: worker.kode, kondisi: i === 1 ? "KURANG_BUGAR" : i === 3 ? "ADA_KELUHAN" : "BAIK", keluhan: i === 3 ? ["Dizziness", "Lack of sleep"] : [], metode: "TAP_KARTU", persetujuan: true, waktu: wib(s.tanggal, 7, 40 + i * 2) }))
  s = { ...s, management: { ...managementOf(s), shifts: managementOf(s).shifts.map(row => row.id === shift.id ? { ...row, readiness: { checkins: [...(row.readiness?.checkins ?? []), ...morning], reviews: row.readiness?.reviews ?? [], baselines: row.readiness?.baselines ?? [] } } : row) } }
  s = recompute(s)
  for (const worker of s.pekerja) {
    const candidate = kandidatUntuk(s, worker)
    if (candidate.pemicu && !s.konfirmasi.some(row => row.pekerjaKode === worker.kode)) s = run(s, { type: "KONFIRMASI", pekerjaKode: worker.kode, profil: candidate.saranProfil ?? "PEKERJA_BARU", hari: 1 })
  }
  s = checkpointShift(recompute(s))
  return notice(audit(s, "SIAPKAN_OPERASIONAL", `${workers.length} workers: data consent active, ${history.length} history shifts, ${readings.length} Station hours.`), "ok", "Operational data ready: access approved, Station readings and shift history recorded, P scores recalculated.")
}

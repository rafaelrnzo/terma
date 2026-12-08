import { currentShift } from "./management-state"
import { JAM_SHIFT, TUGAS, ZONA } from "./config"
import type { AppState, Action } from "./store-state"

export function shiftActionError(s: AppState, a: Action): string {
  if (!s.management) return ""
  if (a.type === "INPUT_BACAAN" && (!ZONA.some(zone => zone.kode === a.zonaKode) || !JAM_SHIFT.includes(a.jamMulai) || !Number.isFinite(a.isbb) || a.isbb < 0 || a.isbb > 60 || !a.idAlat.trim())) return "Enter zone, interval, device ID, and WBGT between 0–60 °C."
  if (a.type === "KONFIRMASI" && (!Number.isInteger(a.hari) || a.hari < 1 || a.hari > (currentShift(s)?.calculationVersion === "PDF_V0" ? 14 : 5) || !["NORMAL", "PEKERJA_BARU", "BERPENGALAMAN_KEMBALI"].includes(a.profil))) return "Invalid profile or adaptation day."
  if ((a.type === "KONFIRMASI" || a.type === "UBAH_PENUGASAN") && !s.pekerja.some(worker => worker.kode === a.pekerjaKode)) return "Worker is not a participant of the open shift."
  if (a.type === "UBAH_PENUGASAN" && (!ZONA.some(zone => zone.kode === a.zonaKode) || !TUGAS.some(task => task.kode === a.tugasKode))) return "Zone or task unavailable."
  if (a.type === "SETUJUI" && !s.rencana.some(plan => plan.id === a.rencanaId && plan.tanggal === s.tanggal && !plan.digantikan)) return "Plan is not the active version for this shift."
  if ((a.type === "LAPOR" || a.type === "VERIFIKASI") && (!Number.isFinite(a.menit) || a.menit < 0 || a.menit > 480)) return "Duration must be between 0–480 minutes."
  if (a.type === "LAPOR" && (!a.pelaksana.trim() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.waktu))) return "Enter a valid performer name and action time."
  return ""
}

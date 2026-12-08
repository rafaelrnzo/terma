import { REGU, TUGAS, ZONA } from "./config"
import { managementOf } from "./management-state"
import { audit, notice, tanggalValid } from "./store-utils"
import type { AppState } from "./store-state"
import type { ManagementAction, WorkerInput } from "./management-types"
import { CARD_UID } from "./iot"

export function workerInputError(input: WorkerInput) {
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(input.kode)) return "Worker ID must be 2–32 letters, digits, hyphens, or underscores."
  if (input.nama.trim().length < 2) return "Worker name must be at least 2 characters."
  if (!tanggalValid(input.tanggalMulai)) return "Invalid start date."
  if (!REGU.some(item => item.kode === input.reguKode)) return "Select an available crew."
  if (!TUGAS.some(item => item.kode === input.tugasKode)) return "Select an available task."
  if (!ZONA.some(item => item.kode === input.zonaKode)) return "Select an available zone."
  if (!input.apd.trim()) return "PPE is required."
  if (input.kartuUid && !CARD_UID.test(input.kartuUid)) return "Card UID must look like A1:B2:C3:D4 (hexadecimal, colon-separated)."
  return ""
}

export function workerUsage(s: AppState, kode: string) {
  const management = managementOf(s)
  return management.shifts.filter(shift => shift.workspace.pekerja.some(worker => worker.kode === kode)).length
}

export function manageWorker(s: AppState, a: Extract<ManagementAction, { type: "SIMPAN_PEKERJA" | "HAPUS_PEKERJA" | "ARSIP_PEKERJA" }>): AppState {
  const management = managementOf(s)
  if (a.type === "SIMPAN_PEKERJA") {
    const invalid = workerInputError(a.input)
    if (invalid) return notice(s, "error", invalid)
    const old = a.previousCode ? management.workers.find(worker => worker.kode === a.previousCode) : undefined
    if (a.previousCode && !old) return notice(s, "error", "The worker to edit was not found.")
    if (old && ((old.revision ?? 1) !== a.expectedRevision || old.kode !== a.input.kode)) return notice(s, "error", "Worker data has changed or the ID was replaced. Reopen the form.")
    if (!old && management.workers.some(worker => worker.kode === a.input.kode)) return notice(s, "error", "Worker ID is already in use.")
    if (a.input.kartuUid && management.workers.some(worker => worker.kartuUid === a.input.kartuUid && worker.kode !== a.input.kode)) return notice(s, "error", "Card UID is already used by another worker.")
    const worker = { kode: a.input.kode, nama: a.input.nama.trim(), reguKode: a.input.reguKode, tanggalMulai: a.input.tanggalMulai, source: "Worker form", origin: "MANUAL", revision: (old?.revision ?? 0) + 1, diarsipkan: old?.diarsipkan ?? false, kartuUid: a.input.kartuUid || undefined } satisfies AppState["pekerja"][number]
    const assignment = { pekerjaKode: worker.kode, tugasKode: a.input.tugasKode, zonaKode: a.input.zonaKode, apd: a.input.apd.trim(), apdBerubah: a.input.apd !== "Standard", version: (management.assignments.find(item => item.pekerjaKode === worker.kode)?.version ?? 0) + 1 }
    const next = { ...s, management: { ...management, workers: old ? management.workers.map(item => item.kode === old.kode ? worker : item) : [...management.workers, worker], assignments: [...management.assignments.filter(item => item.pekerjaKode !== worker.kode), assignment] } }
    return notice(audit(next, old ? "UBAH_PEKERJA" : "TAMBAH_PEKERJA", `${worker.kode}: ${worker.nama}. Master changes apply to new shifts; earlier shift snapshots are kept.`), "ok", old ? "Worker data updated. Existing shifts keep using the previous snapshot." : "Worker added. Next, select this worker when creating a shift.")
  }
  const worker = management.workers.find(item => item.kode === a.kode)
  if (!worker) return notice(s, "error", "Worker not found.")
  if ((worker.revision ?? 1) !== a.expectedRevision) return notice(s, "error", "Worker data has changed. Reopen the list.")
  if (a.type === "HAPUS_PEKERJA") {
    if (workerUsage(s, worker.kode) || s.rencana.some(plan => plan.pekerjaKode === worker.kode)) return notice(s, "error", "The worker already has shift history. Archive the worker to keep the history.")
    const next = { ...s, management: { ...management, workers: management.workers.filter(item => item.kode !== worker.kode), healthBaselines: (management.healthBaselines ?? []).filter(item => item.pekerjaKode !== worker.kode), assignments: management.assignments.filter(item => item.pekerjaKode !== worker.kode) } }
    return notice(audit(next, "HAPUS_PEKERJA", `${worker.kode}: master data without history deleted.`), "ok", "Worker removed from master data.")
  }
  const next = { ...s, management: { ...management, workers: management.workers.map(item => item.kode === worker.kode ? { ...item, diarsipkan: a.archived, revision: (item.revision ?? 1) + 1 } : item) } }
  return notice(audit(next, "ARSIP_PEKERJA", `${worker.kode}: ${a.archived ? "archived from new shift selection" : "reactivated"}; shift history kept.`), "ok", a.archived ? "Worker archived. Shift history is kept." : "Worker reactivated.")
}

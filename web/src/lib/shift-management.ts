import { managementOf, checkpointShift, workspaceSnapshot } from "./management-state"
import { recompute } from "./store-plans"
import { workflow } from "./workflow"
import { audit, notice, now, tanggalValid, aktor } from "./store-utils"
import type { AppState } from "./store-state"
import type { ManagementAction, ShiftRecord, ShiftWorkspace } from "./management-types"

function shiftWorkspace(s: AppState, tanggal: string, workerCodes: string[]): ShiftWorkspace {
  const management = managementOf(s)
  const selected = new Set(workerCodes)
  const histories = new Map(management.shifts.flatMap(shift => shift.workspace.kehadiran).concat(s.kehadiran).map(row => [`${row.pekerjaKode}:${row.tanggal}`, row]))
  const kehadiran = [...histories.values()].filter(row => selected.has(row.pekerjaKode) && row.tanggal < tanggal)
  return {
    pekerja: management.workers.filter(worker => selected.has(worker.kode)).map(worker => ({ ...worker })),
    penugasan: management.assignments.filter(assignment => selected.has(assignment.pekerjaKode)).map(assignment => ({ ...assignment })),
    kehadiran,
    konfirmasi: [], bacaan: [], prakiraan: s.weather?.data?.records.map(record => ({ ...record })) ?? [], rencana: [], rencanaDihitung: false, tindakan: [], pengiriman: [],
  }
}

function participantsError(s: AppState, tanggal: string, codes: string[]) {
  if (!codes.length) return "Select at least one worker for this shift."
  if (new Set(codes).size !== codes.length) return "Shift participants must not be duplicated."
  const management = managementOf(s)
  for (const code of codes) {
    const worker = management.workers.find(item => item.kode === code)
    if (!worker || worker.diarsipkan || worker.tanggalMulai > tanggal) return "Participant is unavailable, archived, or has not started work by the shift date."
    if (!management.assignments.some(item => item.pekerjaKode === code)) return "Every participant must have an initial assignment."
  }
  return ""
}

export function openShift(s: AppState, shiftId: string): AppState {
  const user = aktor(s)
  if (!user) return notice(s, "error", "Select a user first.")
  const saved = checkpointShift(s)
  const management = managementOf(saved)
  const shift = management.shifts.find(item => item.id === shiftId)
  if (!shift) return notice(s, "error", "Shift not found. Create a shift first.")
  if (user.role === "MANDOR" && !shift.workspace.pekerja.some(worker => worker.reguKode === user.reguKode)) return notice(s, "error", "This shift does not include your crew.")
  if (management.activeId === shift.id) return s
  return audit({ ...saved, ...shift.workspace, tanggal: shift.tanggal, management: { ...management, activeId: shift.id } }, "BUKA_SHIFT", `${shift.id}: ${shift.nama}`)
}

export function manageShift(s: AppState, a: Exclude<ManagementAction, { type: "SIMPAN_PEKERJA" | "HAPUS_PEKERJA" | "ARSIP_PEKERJA" }>): AppState {
  if (a.type === "BUKA_SHIFT") return openShift(s, a.shiftId)
  const user = aktor(s)
  if (!user) return notice(s, "error", "Select a user first.")
  const saved = checkpointShift(s)
  const management = managementOf(saved)
  if (a.type === "BUAT_SHIFT") {
    if (!tanggalValid(a.tanggal)) return notice(s, "error", "Invalid shift date.")
    if (a.nama.trim().length < 3) return notice(s, "error", "Shift name must be at least 3 characters.")
    if (management.shifts.some(shift => shift.tanggal === a.tanggal)) return notice(s, "error", "A shift already exists on this date. Open the existing shift.")
    const invalid = participantsError(s, a.tanggal, a.workerCodes)
    if (invalid) return notice(s, "error", invalid)
    const workspace = shiftWorkspace(saved, a.tanggal, a.workerCodes)
    const readiness = { checkins: [], reviews: [], baselines: (management.healthBaselines ?? []).filter(row => a.workerCodes.includes(row.pekerjaKode)).map(row => ({ ...row })) }
    const shift: ShiftRecord = { id: a.tanggal, tanggal: a.tanggal, nama: a.nama.trim(), status: "DRAFT", calculationVersion: "PDF_V0", dibuatOleh: user.nama, dibuatPada: now(), workspace, readiness }
    const next = { ...saved, ...workspace, tanggal: a.tanggal, management: { ...management, activeId: shift.id, shifts: [...management.shifts, shift] } }
    return notice(audit(recompute({ ...next, rencanaDihitung: true }), "BUAT_SHIFT", `${shift.id}: ${shift.nama}, ${workspace.pekerja.length} ${workspace.pekerja.length === 1 ? "participant" : "participants"}. Master snapshot saved.`), "ok", "Shift draft created. Start with worker preparation and heat readings.")
  }
  const shift = management.shifts.find(item => item.id === a.shiftId)
  if (!shift) return notice(s, "error", "Shift not found.")
  const issued = shift.workspace.rencana.some(plan => plan.disetujuiOleh) || shift.workspace.tindakan.length > 0
  if (a.type === "HAPUS_SHIFT" || a.type === "UBAH_SHIFT") {
    if (shift.status !== "DRAFT" || issued) return notice(s, "error", "Participants and drafts can only be changed or deleted before any approval or action.")
    if (a.type === "HAPUS_SHIFT") {
      const workspace: ShiftWorkspace = { pekerja: [], penugasan: [], kehadiran: [], konfirmasi: [], bacaan: [], prakiraan: [], rencana: [], rencanaDihitung: false, tindakan: [], pengiriman: [] }
      const active = management.activeId === shift.id
      const next = { ...saved, ...(active ? workspace : workspaceSnapshot(saved)), management: { ...management, activeId: active ? null : management.activeId, shifts: management.shifts.filter(item => item.id !== shift.id) } }
      return notice(audit(next, "HAPUS_DRAFT_SHIFT", `${shift.id}: unapproved draft deleted.`), "ok", "Shift draft deleted. Worker master data is kept.")
    }
    if (a.nama.trim().length < 3) return notice(s, "error", "Shift name must be at least 3 characters.")
    const invalid = participantsError(s, shift.tanggal, a.workerCodes)
    if (invalid) return notice(s, "error", invalid)
    const checkins = shift.readiness?.checkins.filter(row => a.workerCodes.includes(row.pekerjaKode)) ?? []
    const workspace = { ...shiftWorkspace(saved, shift.tanggal, a.workerCodes), kehadiran: shift.workspace.kehadiran.filter(row => a.workerCodes.includes(row.pekerjaKode)), bacaan: shift.workspace.bacaan, prakiraan: shift.workspace.prakiraan }
    const readiness = shift.readiness ? { checkins, reviews: [], baselines: (management.healthBaselines ?? []).filter(row => a.workerCodes.includes(row.pekerjaKode)).map(row => ({ ...row })) } : undefined
    const shifts = management.shifts.map(item => item.id === shift.id ? { ...item, nama: a.nama.trim(), workspace, readiness } : item)
    const next = { ...saved, ...(management.activeId === shift.id ? workspace : workspaceSnapshot(saved)), management: { ...management, shifts } }
    return notice(audit(next, "UBAH_DRAFT_SHIFT", `${shift.id}: draft participants and name updated. Draft plans need recalculating.`), "ok", "Draft updated. Check assignments and recalculate the plans.")
  }
  if (management.activeId !== shift.id) return notice(s, "error", "Open the shift to process first.")
  const steps = workflow(s, user)
  if (a.type === "TERBITKAN_SHIFT") {
    if (shift.status !== "DRAFT") return notice(s, "error", "Only drafts can be published.")
    if (!steps[3].selesai) return notice(s, "error", "Calculate and approve all participant plans before publishing the shift.")
    const next = { ...saved, management: { ...management, shifts: management.shifts.map(item => item.id === shift.id ? { ...item, status: "ACTIVE" as const, diterbitkanPada: now() } : item) } }
    return notice(audit(next, "TERBITKAN_SHIFT", `${shift.id}: plans approved, ready to share with foremen.`), "ok", "Shift published. Next, share the instructions with foremen.")
  }
  if (shift.status !== "ACTIVE") return notice(s, "error", "Only a running shift can be closed.")
  if (shift.bands?.some(row=>row.dipakaiPada && !row.dikembalikanPada && !row.dibatalkanPada)) return notice(s,"error","Record the return and cleaning of every Band still in use before closing the shift.")
  if (!steps[5].selesai) return notice(s, "error", "The shift cannot be closed yet: every active plan must be approved and all its actions verified.")
  const next = { ...saved, management: { ...management, shifts: management.shifts.map(item => item.id === shift.id ? { ...item, status: "CLOSED" as const, ditutupPada: now(), ditutupOleh: user.nama } : item) } }
  return notice(audit(next, "TUTUP_SHIFT", `${shift.id}: closed by ${user.nama}; snapshot and report are now read-only.`), "ok", "Shift finished and closed. The final report can be opened or printed.")
}

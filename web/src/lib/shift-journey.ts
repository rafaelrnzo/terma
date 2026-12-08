import { lingkupPekerja } from "./access"
import { REGU } from "./config"
import { isiPesan, rencanaAktif } from "./store-plans"
import type { AppState } from "./store-state"
import { workflow } from "./workflow"
import type { Role, User } from "./types"

export interface ShiftFocus {
  href: string
  title: string
  description: string
  cta: string
  state: "action" | "waiting" | "complete"
  owner: Role
  stage: 1 | 2 | 3 | 4
}

const preparation = [
  { href: "/impor", title: "Complete workers & assignments", description: "Make sure workers, crews, tasks, and attendance history are available for this shift.", cta: "Prepare data", owner: "PETUGAS_DATA", stage: 1 },
  { href: "/paparan", title: "Confirm worker adaptation", description: "Review new workers, returning workers, and incomplete histories before approving plans.", cta: "Review adaptation", owner: "HSE", stage: 1 },
  { href: "/pengukuran", title: "Complete zone heat readings", description: "Some intervals still lack valid readings. Complete the measurements or review assignment changes with HSE.", cta: "Check readings", owner: "PETUGAS_DATA", stage: 1 },
] satisfies Omit<ShiftFocus, "state">[]

export function shiftJourney(state: AppState, user: User) {
  const workers = lingkupPekerja(user, state.pekerja)
  const workerIds = new Set(workers.map(worker => worker.kode))
  const plans = rencanaAktif(state).filter(plan => workerIds.has(plan.pekerjaKode))
  const approved = plans.filter(plan => plan.disetujuiOleh)
  const planIds = new Set(approved.map(plan => plan.id))
  const actions = state.tindakan.filter(action => planIds.has(action.rencanaId))
  const crews = REGU.filter(crew => user.role !== "MANDOR" || crew.kode === user.reguKode)
  const deliveries = crews.map(crew => {
    const { rencanaIds } = isiPesan(state, crew.kode)
    const id = `${crew.kode}:${rencanaIds.join("+")}`
    return { crew, hasPlans: rencanaIds.length > 0, delivery: state.pengiriman.find(item => item.id === id && item.status !== "GAGAL") }
  }).filter(item => item.hasPlans)
  const steps = workflow(state, user)
  const needsReport = actions.filter(action => action.status === "DIAKUI" || action.status === "BELUM_SELESAI")
  const needsVerification = actions.filter(action => action.status === "TINDAKAN_DILAPORKAN")
  const verified = actions.filter(action => action.status === "TERVERIFIKASI").length
  const isClosed = steps[5].selesai
  const focus = (): ShiftFocus => {
    if (user.role === "MANDOR") {
      if (deliveries.some(item => item.delivery && !item.delivery.diakui)) return { href: "/instruksi", title: "Acknowledge instructions for your crew", description: "Read the HSE-approved schedule, then acknowledge receipt. Acknowledging does not mean the work is done.", cta: "Read & acknowledge instructions", state: "action", owner: "MANDOR", stage: 3 }
      if (needsReport.length) return { href: "/tindakan", title: "Record crew execution", description: `${needsReport.length} ${needsReport.length === 1 ? "action awaits" : "actions await"} a report. Enter the actual duration and note if an instruction could not be carried out.`, cta: "Record execution", state: "action", owner: "MANDOR", stage: 3 }
      if (needsVerification.length) return { href: "/tindakan", title: "Your report awaits HSE verification", description: "Execution has been reported. HSE must check the report before its duration becomes verified exposure.", cta: "View report status", state: "waiting", owner: "HSE", stage: 4 }
      if (isClosed) return { href: "/tindakan", title: "Crew report verified", description: "All actions for the current plan version have been checked by HSE. Plan changes may require new instructions.", cta: "View verification results", state: "complete", owner: "MANDOR", stage: 4 }
      return { href: "/instruksi", title: "Waiting for instructions from HSE", description: "HSE needs to approve and share the plan version for your crew. You do not need to fill in or approve HSE plans.", cta: "View instruction readiness", state: "waiting", owner: "HSE", stage: 3 }
    }
    if ((user.role === "HSE" || user.role === "ADMIN") && needsVerification.length) return { href: "/tindakan", title: "Check execution reports", description: `${needsVerification.length} foreman ${needsVerification.length === 1 ? "report awaits" : "reports await"} review. Verify the duration or return it as unfinished.`, cta: "Verify reports", state: "action", owner: "HSE", stage: 4 }
    const pendingPreparation = preparation.find(item => !steps.find(step => step.href === item.href)?.selesai && ((user.role === "HSE" || user.role === "ADMIN") || item.href !== "/paparan"))
    if (pendingPreparation) return { ...pendingPreparation, owner: (user.role === "HSE" || user.role === "ADMIN") ? "HSE" : "PETUGAS_DATA", state: "action" }
    if (user.role === "PETUGAS_DATA") return { href: "/ringkasan", title: "Data ready for HSE review", description: "Workers and heat readings are available. Next, HSE confirms adaptation and approves plans; approval is not part of your role.", cta: "View shift summary", state: "waiting", owner: "HSE", stage: 2 }
    if (!steps[3].selesai) return { href: "/rencana", title: "Review & approve plans", description: `${approved.length} of ${workers.length} plans approved. Open each worker's reasons, schedule, and data quality before approving.`, cta: "Review plans", state: "action", owner: "HSE", stage: 2 }
    if (deliveries.some(item => !item.delivery)) return { href: "/instruksi", title: "Share instructions with foremen", description: "Plans are approved. Copy or preview the message per crew, then record that it was shared; foremen acknowledge receipt separately.", cta: "Prepare instructions", state: "action", owner: "HSE", stage: 3 }
    if (deliveries.some(item => !item.delivery?.diakui)) return { href: "/instruksi", title: "Waiting for foreman acknowledgement", description: "Instruction sharing has been recorded. The crew's foreman must acknowledge this version before reporting execution.", cta: "View instruction receipt", state: "waiting", owner: "MANDOR", stage: 3 }
    if (!isClosed) return { href: "/tindakan", title: "Waiting for foreman report", description: "Instructions acknowledged. The foreman records actual duration and actions, then HSE verifies the report.", cta: "View crew execution", state: "waiting", owner: "MANDOR", stage: 3 }
    return { href: "/laporan", title: "Shift verified", description: "All actions for active plans have been verified. Review the recap, data gaps, and activity trail before printing the report.", cta: "Open shift report", state: "complete", owner: "HSE", stage: 4 }
  }
  return { focus: focus(), steps, workers: workers.length, approved: approved.length, verified, reportPending: needsReport.length, verifyPending: needsVerification.length, isClosed }
}

export function guideRoutes(role: Role) {
  switch (role) {
    case "ADMIN": return ["/pengelola", "/impor", "/monitoring", "/klinik", "/laporan"]
    case "KLINIK": return ["/klinik", "/impor", "/kesehatan"]
    case "HSE": return ["/impor", "/paparan", "/pengukuran", "/rencana", "/instruksi", "/tindakan", "/laporan"]
    case "PETUGAS_DATA": return ["/impor", "/pengukuran", "/ringkasan"]
    case "MANDOR": return ["/instruksi", "/tindakan"]
    case "PEGAWAI": return ["/pegawai"]
  }
}

export function guideItinerary(state: AppState, user: User) {
  const routes = guideRoutes(user.role)
  if (user.role === "HSE" || user.role === "ADMIN") {
    const workers = new Set(lingkupPekerja(user, state.pekerja).map(worker => worker.kode))
    const plans = rencanaAktif(state).filter(plan => workers.has(plan.pekerjaKode))
    const plan = plans.find(item => !item.disetujuiOleh) ?? plans[0]
    if (plan) routes.splice(4, 0, `/pekerja/${encodeURIComponent(plan.pekerjaKode)}`)
  }
  return routes
}

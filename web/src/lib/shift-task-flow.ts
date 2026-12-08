import { currentShift } from "./management-state"
import { workflow } from "./workflow"
import { rencanaAktif, isiPesan } from "./store-plans"
import { scopedWorkspace } from "./workspace"
import { REGU } from "./config"
import type { AppState } from "./store-state"
import type { Role, User } from "./types"

export type ShiftTaskKey = "participants" | "sensors" | "plans" | "instructions" | "execution" | "finish"
export interface ShiftTask { key: ShiftTaskKey; title: string; description: string; done: boolean; owners: Role[]; progress: string; optional?: boolean }

export function shiftTaskFlow(workspace: AppState, user: User) {
  const state = scopedWorkspace(workspace, user)
  const shift = currentShift(workspace)
  const progress = workflow(state, user)
  const plans = rencanaAktif(state)
  const planIds = new Set(plans.map(plan => plan.id))
  const actions = state.tindakan.filter(action => planIds.has(action.rencanaId))
  const crews = REGU.filter(crew => state.pekerja.some(worker => worker.reguKode === crew.kode))
  const allShared = plans.length > 0 && progress[3].selesai && crews.every(crew => {
    const { rencanaIds } = isiPesan(state, crew.kode)
    return state.pengiriman.some(delivery => delivery.id === `${crew.kode}:${rencanaIds.join("+")}` && delivery.status === "DIBAGIKAN_MANUAL")
  })
  const submitted = actions.filter(action => action.status === "TINDAKAN_DILAPORKAN" || action.status === "TERVERIFIKASI").length
  const published = shift?.status === "ACTIVE" || shift?.status === "CLOSED"
  const steps: ShiftTask[] = [
    { key: "participants", title: "Data & adaptation", description: "05:30 · Check participants, assignments and adaptation history. Worker check-in happens after the morning briefing.", done: progress[0].selesai && progress[1].selesai, owners: ["HSE"], progress: progress[1].progress },
    { key: "sensors", title: "Weather & zone readings", description: "The forecast supports the morning draft. Station readings update plans during the shift; a full day of readings is not needed to start the review.", done: progress[2].selesai, optional: true, owners: ["HSE", "PETUGAS_DATA"], progress: progress[2].progress },
    { key: "plans", title: "Review plans", description: "06:30 · Review each worker's status, P score and limits. Approve the plan version, then publish.", done: progress[3].selesai && published, owners: ["HSE"], progress: progress[3].progress },
    { key: "instructions", title: "Instructions", description: "06:45 · Share only the approved version. Foremen receive the crew schedule and acknowledge it.", done: published && progress[4].selesai, owners: allShared ? ["MANDOR"] : ["HSE"], progress: progress[4].progress },
    { key: "execution", title: "Execution", description: "07:00–17:00 · Workers check in, foremen monitor their crew and record actual durations. The Clinic receives condition answers privately.", done: actions.length > 0 && submitted === actions.length && progress[3].selesai, owners: ["MANDOR"], progress: `${submitted}/${actions.length} ${actions.length === 1 ? "action" : "actions"} reported` },
    { key: "finish", title: "Verify & close", description: "HSE checks the reports, then closes the shift to finalise the report.", done: shift?.status === "CLOSED", owners: ["HSE"], progress: progress[5].progress },
  ]
  const firstPending = steps.findIndex(step => !step.done && !step.optional)
  return { steps, current: firstPending < 0 ? steps.length - 1 : firstPending, actions, plans, crews, allShared, verified: progress[5].selesai }
}

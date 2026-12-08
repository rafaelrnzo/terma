import { currentShift, managementOf } from "./management-state"
import { shiftJourney } from "./shift-journey"
import type { AppState } from "./store-state"
import type { User } from "./types"

export function managedJourney(s: AppState, user: User) {
  const legacy = shiftJourney(s, user)
  const shift = currentShift(s)
  const hub = shift ? `/shift/${shift.id}` : "/ringkasan"
  let focus = legacy.focus
  let command: "TERBITKAN_SHIFT" | "TUTUP_SHIFT" | undefined
  if (!shift) {
    const workers = managementOf(s).workers.some(worker => !worker.diarsipkan)
    focus = { ...focus, state: "action", owner: workers ? "HSE" : "PETUGAS_DATA", title: workers ? "Create the first shift draft" : "Add workers first", description: workers ? "Choose a date and participants. Once the draft is created, all work happens inside that shift." : "Enter identity, crew and initial assignment. Then create a shift and select the participants present.", cta: workers ? "Create shift" : "Manage workers", href: workers ? "/ringkasan?buat=1" : "/impor" }
  } else if (shift.status === "CLOSED") {
    focus = { ...focus, state: "complete", title: "Shift finished and closed", description: `Closed by ${shift.ditutupOleh ?? "HSE"}. Open the final report or create the next shift from the shift list.`, href: "/laporan", cta: "Open final report" }
  } else if (shift.status === "DRAFT" && legacy.steps[3].selesai) {
    command = "TERBITKAN_SHIFT"
    focus = { ...focus, state: (user.role === "HSE" || user.role === "ADMIN") ? "action" : "waiting", owner: "HSE", title: "Publish the shift so instructions can be shared", description: "All participant plans are approved. HSE publishes the draft, then shares instructions with the foreman.", href: hub, cta: "Publish shift" }
  } else if (shift.status === "ACTIVE" && legacy.steps[5].selesai) {
    command = "TUTUP_SHIFT"
    focus = { ...focus, state: (user.role === "HSE" || user.role === "ADMIN") ? "action" : "waiting", owner: "HSE", title: "All actions verified. Close the shift.", description: "HSE closes the shift to lock records and finalise the report. Opening the report alone does not close the shift.", href: hub, cta: "Close shift" }
  }
  return { ...legacy, focus, command, hub, shift }
}

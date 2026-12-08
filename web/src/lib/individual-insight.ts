import { ATURAN_FIXTURE, TUGAS, ZONA } from "./config"
import { hitungRencana } from "./rules"
import { kandidatUntuk, type AppState } from "./store"
import type { IntervalPlan, Pekerja, Rencana } from "./types"

export type InsightLevel = "BELUM_ADA" | "DATA_KURANG" | "BATASI" | "ADAPTASI" | "PANTAU"

export interface IndividualInsight {
  level: InsightLevel
  headline: string
  summary: string
  validIntervals: number
  missingIntervals: number
  blockedIntervals: number
  peakIsbb: number | null
  plannedMinutes: number
  actions: string[]
  reasons: string[]
  intervals: IntervalPlan[]
}

const isMeasured = (interval: IntervalPlan) => interval.kualitas === "TERUKUR" || interval.kualitas === "REPLAY"

/**
 * Preview of exposure signals from an existing, versioned plan. This does not estimate illness
 * probability or infer a worker's medical condition. Unknown measurements stay unknown.
 */
export function individualInsight(plan?: Rencana): IndividualInsight {
  if (!plan) return {
    level: "BELUM_ADA",
    headline: "No plan to review yet",
    summary: "Calculate a plan for this date before viewing worker exposure signals.",
    validIntervals: 0,
    missingIntervals: 0,
    blockedIntervals: 0,
    peakIsbb: null,
    plannedMinutes: 0,
    actions: ["Complete the assignment and WBGT measurement, then calculate the plan with HSE."],
    reasons: [],
    intervals: [],
  }

  const valid = plan.intervals.filter(isMeasured)
  const missing = plan.intervals.filter(interval => !isMeasured(interval))
  const blocked = valid.filter(interval => interval.barisNab === null)
  const peakIsbb = valid.length ? Math.max(...valid.map(interval => interval.isbb!).filter(Number.isFinite)) : null
  const needsReview = plan.status === "TINJAU_HSE" || missing.length > 0

  let level: InsightLevel
  let headline: string
  let summary: string
  if (blocked.length > 0 || plan.status === "BATASI_ATAU_PINDAHKAN") {
    level = "BATASI"
    headline = "Some intervals need limiting"
    summary = `${blocked.length} interval${blocked.length === 1 ? "" : "s"} with readings have no work allocation under the applied rule.${missing.length ? ` ${missing.length} other interval${missing.length === 1 ? "" : "s"} lack a valid reading.` : ""} HSE needs to review changes to task, location, or timing.`
  } else if (missing.length > 0 || valid.length === 0) {
    level = "DATA_KURANG"
    headline = "Estimate cannot be completed yet"
    summary = `${missing.length} of ${plan.intervals.length} intervals lack a valid WBGT reading. No health conclusion is drawn from this data gap.`
  } else if (needsReview) {
    level = "DATA_KURANG"
    headline = "HSE review needed"
    summary = "The plan needs an HSE check before heat exposure. See the reasons and data sources below."
  } else if (plan.status === "ADAPTASI_DIPERLUKAN") {
    level = "ADAPTASI"
    headline = "Acclimatization needs monitoring"
    summary = `The plan limits exposure to ${plan.totalKerjaMenit} min today. Field supervision is still required during acclimatization.`
  } else {
    level = "PANTAU"
    headline = "Monitor during the shift"
    summary = "The plan has a reading for every interval. Worker condition still needs monitoring; plan status is not a statement of health."
  }

  const actions = [...plan.usulan]
  if (missing.length > 0 && !actions.some(action => action.includes("WBGT measurement"))) {
    actions.unshift("Re-measure WBGT for intervals without a valid reading before heat exposure.")
  }
  if (plan.status === "ADAPTASI_DIPERLUKAN") {
    actions.push("Make sure the foreman monitors acclimatizing workers and reports heat complaints to HSE.")
  }
  actions.push("Confirm the worker's condition in person; if heat-related symptoms appear, follow the site emergency response procedure.")

  return {
    level,
    headline,
    summary,
    validIntervals: valid.length,
    missingIntervals: missing.length,
    blockedIntervals: blocked.length,
    peakIsbb,
    plannedMinutes: plan.totalKerjaMenit,
    actions,
    reasons: plan.alasan,
    intervals: plan.intervals,
  }
}

/** Read-only comparison: never writes to the saved plan or changes an approval. */
export function simulateZone(state: AppState, worker: Pekerja, zoneCode: string) {
  const assignment = state.penugasan.find(item => item.pekerjaKode === worker.kode)
  const task = TUGAS.find(item => item.kode === assignment?.tugasKode)
  if (!assignment || !task || !ZONA.some(zone => zone.kode === zoneCode) || zoneCode === assignment.zonaKode) return null
  const result = hitungRencana({
    tanggal: state.tanggal,
    pekerja: worker,
    penugasan: { ...assignment, zonaKode: zoneCode },
    tugas: task,
    kandidat: kandidatUntuk(state, worker),
    konfirmasi: state.konfirmasi.find(item => item.pekerjaKode === worker.kode),
    bacaan: state.bacaan,
    prakiraan: state.prakiraan,
    aturan: ATURAN_FIXTURE,
  })
  return {
    status: result.status,
    plannedMinutes: result.totalKerjaMenit,
    missingIntervals: result.intervals.filter(interval => !isMeasured(interval)).length,
    blockedIntervals: result.intervals.filter(interval => isMeasured(interval) && interval.barisNab === null).length,
  }
}

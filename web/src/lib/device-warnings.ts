import { bandPhysiology, type BandReading } from "./band-physiology"
import { currentShift } from "./management-state"
import { bandWornWithConsent } from "./personal-telemetry"
import { drinkDeficit } from "./drink-monitor"
import { consentedAge } from "./clinic"
import type { AppState } from "./store-state"

/** Flowchart Perhitungan TERMA §5–6 (parameter table): pilot thresholds, not clinical validation. */
export const DEVICE_RULES = {
  coreNotAcclimatised: 38.0, // ACGIH, monitored worker not yet acclimatised
  coreAcclimatised: 38.5,
  coreMargin: 0.5, // "watch" band below the threshold
  bandWatchPoints: 2,
  strainMinutes: 5, // HR ≥ 180 − age held this long
} as const

export interface DeviceWarnings { band?: "WASPADA" | "MERAH"; drink?: { visits: number; target: number }; reasons: string[] }

/** Band core-temperature and drink-deficit warnings for one worker in the current shift, from recorded telemetry only. */
export function deviceWarnings(s: AppState, code: string, acclimatised: boolean): DeviceWarnings {
  const events = (currentShift(s)?.personalTelemetry ?? []).filter(event => event.pekerjaKode === code)
  const reasons: string[] = []
  const result: DeviceWarnings = { reasons }

  const readings = events.filter((event): event is BandReading => event.type === "BAND_READING" && bandWornWithConsent(s, event.deviceId, code, event.observedAt))
  const core = bandPhysiology(readings)?.estimate?.temperature
  if (core !== undefined) {
    const threshold = acclimatised ? DEVICE_RULES.coreAcclimatised : DEVICE_RULES.coreNotAcclimatised
    if (core >= threshold) { result.band = "MERAH"; reasons.push(`Band: estimated core temperature reached the ${threshold.toFixed(1)} °C threshold — stop exposure and check the worker. Details in Clinic.`) }
    else if (core >= threshold - DEVICE_RULES.coreMargin) { result.band = "WASPADA"; reasons.push(`Band watch: estimated core temperature approaching the ${threshold.toFixed(1)} °C threshold (+${DEVICE_RULES.bandWatchPoints}).`) }
  }

  // Heat strain sign: heart rate held at or above 180 − age for the last five minutes (age from the consented clinic profile).
  const age = consentedAge(s, code)
  const latest = readings.at(-1)
  if (age !== undefined && latest && result.band !== "MERAH") {
    const end = Date.parse(latest.observedAt)
    const window = readings.filter(row => Date.parse(row.observedAt) >= end - DEVICE_RULES.strainMinutes * 60_000)
    const covered = window.length > 0 && end - Date.parse(window[0].observedAt) >= (DEVICE_RULES.strainMinutes - 0.5) * 60_000
    if (covered && window.every(row => row.heartRate >= 180 - age)) {
      result.band = "MERAH"
      reasons.push(`Band: heart rate held above the age-based limit for ${DEVICE_RULES.strainMinutes} minutes — stop exposure and check the worker. Detailed values in Clinic.`)
    }
  }

  const drink = drinkDeficit(currentShift(s), code)
  if (drink?.behind) {
    result.drink = { visits: drink.visits, target: Math.floor(drink.target) }
    reasons.push(`Drink deficit: ${drink.visits} of ${Math.floor(drink.target)} target Water Station visits so far. A sign of gaps between visits, not a volume measure or dehydration diagnosis.`)
  }
  return result
}

import { describe, expect, it } from "vitest"
import { hasConsent } from "./clinic"
import { kidneyReferrals } from "./heat-dose"
import { validateManagement } from "./management-validation"
import { rencanaAktif } from "./store-plans"
import { reducer } from "./store-reducer"
import type { AppState } from "./store-state"
import { emptyWorkspaceState, readDemoState } from "./workspace-document"

const asUser = (s: AppState, userId: string): AppState => ({ ...s, sesi: { userId, masuk: "2026-11-10T00:00:00Z" } })
const company = () => asUser(reducer(emptyWorkspaceState("2026-11-10"), { type: "SINKRON_PERUSAHAAN" }), "admin-demo")

describe("SIAPKAN_OPERASIONAL", () => {
  it("leaves no zero P score, forecast-only source or empty clinic view", () => {
    const s = reducer(company(), { type: "SIAPKAN_OPERASIONAL" })
    expect(s.notice?.tipe).toBe("ok")
    const plans = rencanaAktif(s)
    expect(plans).toHaveLength(8)
    expect(plans.every(plan => (plan.personalScore ?? 0) > 0)).toBe(true)
    expect(plans.every(plan => plan.intervals.every(row => row.kualitas === "TERUKUR"))).toBe(true)
    expect(s.management!.workers.every(worker => hasConsent(s, worker.kode, "MCU"))).toBe(true)
    const kidney = kidneyReferrals(s)
    expect(kidney.p75).not.toBeNull()
    expect(kidney.rows.filter(row => row.d90 > 0).length).toBeGreaterThan(4)
    // The saved document must load again on the server.
    expect(() => validateManagement(s)).not.toThrow()
    expect(() => readDemoState(JSON.stringify(s))).not.toThrow()
  })

  it("is Admin only and safe to run twice", () => {
    const denied = reducer(asUser(company(), "hse-ratna"), { type: "SIAPKAN_OPERASIONAL" })
    expect(denied.notice?.tipe).toBe("error")
    const once = reducer(company(), { type: "SIAPKAN_OPERASIONAL" })
    const twice = reducer(once, { type: "SIAPKAN_OPERASIONAL" })
    expect(twice.management!.shifts).toHaveLength(once.management!.shifts.length)
    expect(twice.bacaan).toHaveLength(once.bacaan.length)
  })
})

"use client"
import { useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/app-shell"
import { ModuleTabs } from "@/components/module-tabs"
import { DrinkReview } from "@/components/drink-review"
import { StationReadings } from "@/components/station-readings"
import { ShiftHealthReview } from "@/components/shift-health-review"
import { ShiftMonitoring } from "@/components/shift-monitoring"
import dynamic from "next/dynamic"
import { useApp } from "@/lib/store"
import { currentShift } from "@/lib/management-state"
import { pageAllowedFor } from "@/lib/navigation"
import { tanggalLabel } from "@/lib/workspace"

const ShiftAnalytics = dynamic(() => import("@/components/shift-analytics").then(module => module.ShiftAnalytics), { loading: () => <div className="grid gap-6 xl:grid-cols-2" role="status" aria-label="Loading analytics"><div className="summon-panel p-6"><h2>Zone heat profile</h2><div className="skeleton-value mt-6 h-64" /></div><div className="summon-panel p-6"><h2>Worker acclimatisation</h2><div className="skeleton-value mt-6 h-64" /></div></div> })

export function MonitoringWorkspace() {
  const tab = useSearchParams().get("tab")
  const { state, user } = useApp()
  if (!user) return null
  const shift = currentShift(state)
  const canAnalyze = pageAllowedFor(user, "/analitik")
  const canAttend = pageAllowedFor(user, "/absensi")
  const canMeasure = pageAllowedFor(user, "/pengukuran")
  const tabs = [{key:"pemantauan",label:"Monitoring",href:"/monitoring"},...(canAttend ? [{key:"absensi",label:"Attendance",href:"/monitoring?tab=absensi"},{key:"minum",label:"Drinking",href:"/monitoring?tab=minum"}] : []),...(canMeasure ? [{key:"isbb",label:"WBGT readings",href:"/monitoring?tab=isbb"}] : []),...(canAnalyze ? [{key:"analitik",label:"Analytics",href:"/monitoring?tab=analitik"}] : [])]
  const active = tab === "analitik" && canAnalyze ? "analitik" : tab === "absensi" && canAttend ? "absensi" : tab === "minum" && canAttend ? "minum" : tab === "isbb" && canMeasure ? "isbb" : "pemantauan"
  return <><PageHeader title={user.role === "MANDOR" ? "Crew monitoring" : "Monitoring shift"} summary={shift ? `${shift.nama} · ${tanggalLabel(shift.tanggal)}` : undefined} />{tabs.length > 1 && <ModuleTabs label="Monitoring shift" active={active} tabs={tabs} />}<div className="module-panel" key={active}>{active === "analitik" ? <ShiftAnalytics /> : active === "absensi" ? <ShiftHealthReview /> : active === "minum" ? <DrinkReview /> : active === "isbb" ? <StationReadings /> : <ShiftMonitoring />}</div></>
}

"use client"

import Link from "next/link"
import { useState } from "react"
import { PulseIcon as Activity } from "@phosphor-icons/react/dist/csr/Pulse"
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { ArrowsLeftRightIcon as ArrowRightLeft } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight"
import { ClipboardTextIcon as ClipboardCheck } from "@phosphor-icons/react/dist/csr/ClipboardText"
import { InfoIcon as Info } from "@phosphor-icons/react/dist/csr/Info"
import { ShieldWarningIcon as ShieldAlert } from "@phosphor-icons/react/dist/csr/ShieldWarning"
import { WorkflowEmpty } from "@/components/app-shell"
import { OriginBadge, QualityBadge, StatusChip } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { lingkupPekerja } from "@/lib/access"
import { ATURAN_FIXTURE, REGU, TUGAS, ZONA } from "@/lib/config"
import { individualInsight, simulateZone, type InsightLevel } from "@/lib/individual-insight"
import { rentangJam } from "@/lib/rules"
import { rencanaAktif, useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"

const LEVEL_LABEL: Record<InsightLevel, string> = {
  BELUM_ADA: "No data yet",
  DATA_KURANG: "Needs verification",
  BATASI: "Needs restriction",
  ADAPTASI: "Needs monitoring",
  PANTAU: "Scheduled monitoring",
}

export function WorkerPlanInsights({ code }: { code: string }) {
  const { state, user } = useApp()
  const [comparisonZone, setComparisonZone] = useState("")
  if (!user) return null
  const workers = lingkupPekerja(user, state.pekerja)
  const worker = workers.find(item => item.kode === code)
  if (!worker) return null
  const assignment = state.penugasan.find(item => item.pekerjaKode === worker?.kode)
  const plan = rencanaAktif(state).find(item => item.pekerjaKode === worker?.kode)
  const insight = individualInsight(plan)
  const task = TUGAS.find(item => item.kode === assignment?.tugasKode)
  const crew = REGU.find(item => item.kode === worker?.reguKode)
  const zone = ZONA.find(item => item.kode === assignment?.zonaKode)
  const alternative = ZONA.find(item => item.kode === comparisonZone && item.kode !== assignment?.zonaKode)
  const scenario = alternative && worker ? simulateZone(state, worker, alternative.kode) : null
  const focusInterval = insight.intervals.find(item => item.barisNab === null)
    ?? (plan?.status === "ADAPTASI_DIPERLUKAN" ? insight.intervals[0] : undefined)
  const focusMessage = focusInterval
    ? focusInterval.kualitas === "TERUKUR" || focusInterval.kualitas === "REPLAY"
      ? focusInterval.barisNab === null ? "No work allocation under the rules in use." : "Start the shift with worker adaptation supervision."
      : "WBGT reading not yet valid; direct measurement needed."
    : plan?.status === "TINJAU_HSE" ? "The plan still requires HSE review. Check PPE, history, and plan reasons before heat exposure."
      : plan?.status === "BATASI_ATAU_PINDAHKAN" ? "The plan requires exposure restriction. Review the reasons and assignment options with HSE."
        : plan ? "No blocked intervals in this plan. Keep monitoring the worker's condition." : "Calculate the plan to see the attention window."

  return <>

    {!workers.length ? <WorkflowEmpty title="No workers in your scope yet" href="/impor" label="Open worker data">Add workers and assignments before opening individual insights.</WorkflowEmpty> : <>
      <div key={`${worker.kode}-${plan?.id ?? "none"}`} className="insight-content">
        <section className="insight-feature" aria-labelledby="insight-headline">
          <div className="insight-feature-main">
            <h2 id="insight-headline" className="max-w-xl text-xl font-semibold leading-snug">{insight.headline}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-primary-foreground/85 sm:text-base">{insight.summary}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2"><span className="insight-feature-status">{LEVEL_LABEL[insight.level]}</span><span className="text-xs text-primary-foreground">{worker.nama} · {crew?.nama ?? worker.reguKode} · {task?.nama ?? "Not assigned"}</span></div>
          </div>
          <div className="insight-feature-side"><p className="text-xs font-semibold uppercase tracking-wide text-primary-foreground">Attention window</p><p className="mt-2 text-2xl font-semibold tabular-nums">{focusInterval ? rentangJam(focusInterval.jamMulai) : plan ? "Whole shift" : "Not available"}</p><p className="mt-3 text-sm leading-relaxed text-primary-foreground">{focusMessage}</p><div className="mt-5 border-t border-white/25 pt-4 text-xs leading-relaxed text-primary-foreground">Rule-based analysis · {tanggalLabel(state.tanggal)}<br />{zone?.nama ?? "No zone selected"} · plan {plan ? `v${plan.version}` : "none yet"}<br />Exposure indicator for HSE review.</div></div>
        </section>

        <div className="insight-metrics" aria-label="Exposure source summary">
          <Metric label="Reading coverage" value={plan ? `${insight.validIntervals}/${plan.intervals.length}` : "—"} note="valid WBGT intervals" />
          <Metric label="Peak recorded WBGT" value={insight.peakIsbb === null ? "—" : `${insight.peakIsbb.toFixed(1)}°C`} note="not body temperature · may be a replay" />
          <Metric label="Planned exposure" value={plan ? `${insight.plannedMinutes} min` : "—"} note="not a verified duration" />
          <Metric label="Needs measurement" value={plan ? `${insight.missingIntervals}` : "—"} note="intervals without a valid reading" />
        </div>

        <section className="mt-6 border-y py-5" aria-labelledby="insight-factors-title"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 id="insight-factors-title" className="text-base font-semibold">Signals behind this insight</h3><p className="text-xs text-muted-foreground">Read from worker data and the active plan, without personal health input.</p></div><dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Factor label="Task workload" value={task ? sentenceCase(task.beban.replaceAll("_", " ")) : "None yet"} detail={task?.nama ?? "Task not recorded"} /><Factor label="Adaptation allocation" value={plan ? `${plan.persenAdaptasi}% of daily limit` : "Not available"} detail={plan && plan.persenAdaptasi < 100 ? "Needs HSE confirmation and supervision" : "Follow the status in the active plan"} /><Factor label="Work equipment" value={assignment?.apd ?? "Not recorded"} detail={assignment && !ATURAN_FIXTURE.apdDidukung.includes(assignment.apd) ? "Not supported by fixture rules" : "Read from assignment"} /><Factor label="Source quality" value={plan ? sentenceCase(plan.kualitas.replaceAll("_", " ")) : "Not available"} detail={"Check reading origin and time"} /></dl></section>

        {plan && assignment && <Card className="mt-6 bg-secondary/40"><CardHeader className="gap-2"><div className="flex items-center gap-2"><ArrowRightLeft className="size-5 text-primary" aria-hidden /><CardTitle>Zone comparison</CardTitle></div><p className="max-w-3xl text-sm text-muted-foreground">Compare the current plan with another zone based on available readings. This comparison does not change the plan, approvals, or worker assignments.</p></CardHeader><CardContent>
          <div className="grid items-end gap-4 lg:grid-cols-[minmax(240px,330px)_1fr]"><div className="space-y-2"><Label htmlFor="insight-zone">Comparison zone</Label><Select value={alternative?.kode ?? ""} onValueChange={setComparisonZone}><SelectTrigger id="insight-zone" className="w-full bg-card"><SelectValue placeholder="Select a zone to compare" /></SelectTrigger><SelectContent>{ZONA.filter(item => item.kode !== assignment.zonaKode).map(item => <SelectItem key={item.kode} value={item.kode}>{item.nama}</SelectItem>)}</SelectContent></Select></div><p className="max-w-prose text-xs leading-relaxed text-muted-foreground">Results are recalculated from current data with rules {ATURAN_FIXTURE.versi}. Zones without readings are not considered better.</p></div>
          {scenario && alternative && <div className="mt-5 border-t pt-5"><div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">{zone?.nama}</span><ArrowRight className="size-4 text-muted-foreground" aria-hidden /><span className="font-semibold">{alternative.nama}</span><span className="ml-auto inline-flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Comparison result</span><StatusChip status={scenario.status} /></span></div><div className="insight-comparison-grid"><Compare label="Intervals without allocation" before={insight.blockedIntervals} after={scenario.blockedIntervals} unit="h" /><Compare label="Intervals without valid WBGT" before={insight.missingIntervals} after={scenario.missingIntervals} unit="h" /><Compare label="Planned exposure" before={insight.plannedMinutes} after={scenario.plannedMinutes} unit="min" /></div><p className="mt-4 text-xs leading-relaxed text-muted-foreground">Differences in work minutes are plan calculations, not health predictions or permission to move workers. HSE must review PPE, task, location, and real readings before approving changes.</p></div>}
        </CardContent></Card>}

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
          <Card><CardHeader className="gap-2"><div className="flex items-center gap-2"><Activity className="size-5 text-primary" aria-hidden /><CardTitle>Exposure pattern across the shift</CardTitle></div><p className="text-sm text-muted-foreground">Bar height shows <strong>planned</strong> work minutes per hour. WBGT values come from zone readings; data gaps stay empty.</p></CardHeader><CardContent>
            {plan ? <><div className="overflow-x-auto pb-2" tabIndex={0} aria-label="Interval chart, scroll horizontally for all hours"><div className="insight-timeline">
              {insight.intervals.map(interval => <div key={interval.jamMulai} className="insight-interval">
                <div className="insight-interval-top"><span>{interval.isbb === null ? "—" : `${interval.isbb.toFixed(1)}°`}</span><span className="text-xs text-muted-foreground">{interval.kerjaDirencanakan} min</span></div>
                <div className={`insight-bar-track ${interval.barisNab === null ? "insight-bar-uncertain" : ""}`} role="img" aria-label={`${rentangJam(interval.jamMulai)}: ${interval.kerjaDirencanakan} planned work minutes; quality ${interval.kualitas.replaceAll("_", " ")}`}><span style={{ height: `${interval.kerjaDirencanakan / 60 * 100}%` }} /></div>
                <p className="mt-2 text-center text-xs font-medium tabular-nums">{String(interval.jamMulai).padStart(2, "0")}.00</p>
                <p className="mt-1 text-center text-xs leading-tight text-muted-foreground">{interval.barisNab === null ? "Review" : "Plan"}</p>
              </div>)}
            </div></div><p className="mt-3 text-xs text-muted-foreground">Readings: {insight.validIntervals} intervals · {insight.missingIntervals} not yet valid · {insight.blockedIntervals} without allocation under fixture rules.</p></> : <p className="text-sm text-muted-foreground">Chart available once the plan is calculated.</p>}
          </CardContent></Card>
          <Card><CardHeader className="gap-2"><div className="flex items-center gap-2"><ShieldAlert className="size-5 text-primary" aria-hidden /><CardTitle>What HSE should check</CardTitle></div><p className="text-sm text-muted-foreground">Actions ordered by data gaps and the current plan.</p></CardHeader><CardContent><ol className="space-y-0 divide-y">{insight.actions.map((action, index) => <li key={`${index}-${action}`} className="flex gap-3 py-3 first:pt-0 last:pb-0"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">{index + 1}</span><span className="text-sm leading-relaxed">{action}</span></li>)}</ol></CardContent></Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,1fr)]">
          <Card><CardHeader><CardTitle>Traceable reasons</CardTitle></CardHeader><CardContent>{plan ? <><div className="mb-4 flex flex-wrap items-center gap-2"><StatusChip status={plan.status} /><QualityBadge kualitas={plan.kualitas} /><OriginBadge origin={worker.origin} /></div><ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">{insight.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></> : <p className="text-sm text-muted-foreground">No plan reasons for this date yet.</p>}</CardContent></Card>
          <Card><CardHeader><div className="flex items-center gap-2"><Info className="size-5 text-primary" aria-hidden /><CardTitle>Confidence limits</CardTitle></div></CardHeader><CardContent className="space-y-4 text-sm leading-relaxed"><p>Check reading origin and time before acting on the analysis. The rules table <strong>{ATURAN_FIXTURE.versi}</strong> has not been approved as an operational reference.</p><p>No symptom, medical condition, or incident outcome data is available yet to train and test individual health predictions. TERMA therefore shows no illness probability or “healthy” label.</p><p className="text-muted-foreground">For field use, HSE rule validation, valid real data, authentication, and model evaluation must be completed first.</p></CardContent></Card>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5 text-sm"><p className="max-w-2xl text-muted-foreground">If a worker reports heat-related complaints, examine them directly and follow the site emergency response procedure. This insight does not delay response.</p><Button asChild variant="outline"><Link href="/rencana"><ClipboardCheck aria-hidden />Review plan<ArrowRight aria-hidden /></Link></Button></div>
      </div>
    </>}
  </>
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <div className="insight-metric"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{note}</p></div>
}

function Compare({ label, before, after, unit }: { label: string; before: number; after: number; unit: string }) {
  return <div className="insight-comparison-item"><p className="text-xs font-medium text-muted-foreground">{label}</p><div className="mt-3 flex items-baseline gap-2 tabular-nums"><span className="text-sm text-muted-foreground">{before}</span><ArrowRight className="size-4 text-muted-foreground" aria-hidden /><strong className="text-xl">{after}</strong><span className="text-xs text-muted-foreground">{unit}</span></div></div>
}

function Factor({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold">{value}</dd><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p></div>
}

function sentenceCase(value: string) { return value.charAt(0) + value.slice(1).toLocaleLowerCase("en-GB") }

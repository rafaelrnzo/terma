"use client"

import Link from "next/link"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { useReducedMotion } from "motion/react"
import { BarChart } from "@/components/charts/bar-chart"
import { Bar } from "@/components/charts/bar"
import { BarXAxis } from "@/components/charts/bar-x-axis"
import { ChartTooltip } from "@/components/charts/tooltip"
import { ACCLIMATISATION_EXAMPLE } from "@/lib/heat-series"

export function AcclimatisationChart() {
  const reduceMotion = useReducedMotion()
  return <section className="summon-panel" aria-labelledby="accl-title">
    <div className="panel-heading"><div><h2 id="accl-title">Start gradually. Monitor acclimatisation.</h2><p>Example new worker · 480-minute shift</p></div><Link href="/rencana?tab=adaptasi" className="panel-link" aria-label="Open worker acclimatisation"><ArrowUpRightIcon size={16} /></Link></div>
    <div className="accl-chart"><div role="img" aria-label="Example acclimatisation limits, days 1 to 5: 96, 192, 288, 384, 480 minutes">
      <BarChart data={ACCLIMATISATION_EXAMPLE} xDataKey="day" aspectRatio="2.5 / 1" margin={{ top: 8, left: 6, right: 6, bottom: 32 }} barGap={.3} animationDuration={reduceMotion ? 0 : 650}>
        <Bar dataKey="minutes" fill="var(--primary)" lineCap={5} showValue valueLabelFormatter={value => `${value}`} animate={!reduceMotion} />
        <BarXAxis showAllLabels />
        <ChartTooltip showDatePill={false} rows={point => [{ color: "var(--primary)", label: `${point.day}`, value: `${point.minutes} min` }]} />
      </BarChart>
    </div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">20% → 100% over five days. Illustration from the proposal; hourly limits still follow the TLV and HSE approval.</p></div>
  </section>
}

import { coreTemperatureSeries } from "./band-physiology"
import type { BodyMetric, BodyRegion, BodySignal } from "./body-monitoring"

const scenarios = [
  { name: "Drinking gap increasing", wbgt: 29.6, heat: true, gap: 58, target: 20, heartRate: 106, skin: 35.1, planned: 216, cap: 384, worked: 148 },
  { name: "Heat exposure increasing", wbgt: 31.8, heat: true, gap: 18, target: 15, heartRate: 118, skin: 35.8, planned: 180, cap: 288, worked: 104 },
  { name: "Work and hydration monitored", wbgt: 27.2, heat: false, gap: 12, target: 30, heartRate: 86, skin: 33.8, planned: 300, cap: 480, worked: 192 },
] as const

/** Presentation-only examples: never create sensor events, consent, plans or medical history. */
export function exampleBodyMonitoring(code: string, date: string, clinical: boolean) {
  const index = [...code].reduce((sum, character) => sum + character.charCodeAt(0), 0) % scenarios.length
  const scenario = scenarios[index]
  const asOf = Date.parse(`${date}T13:40:00+07:00`)
  const observedAt = new Date(asOf).toISOString()
  const drinkAt = new Date(asOf - scenario.gap * 60000).toISOString()
  const missed = scenario.gap > scenario.target * 1.5
  const factors = Number(scenario.heat) + Number(missed)
  const number = (value: number) => value.toFixed(1)
  const summaries: Omit<BodySignal,"metrics" | "explanation" | "action">[] = [
    { key: "heat", title: "Heat exposure", value: `${number(scenario.wbgt)} °C WBGT`, tone: scenario.heat ? "attention" : "recorded", source: "Illustration · Station ST-01", observedAt },
    { key: "hydration", title: "Hydration & drinking point", value: `${scenario.gap} minutes since drinking visit`, tone: missed ? "attention" : "recorded", source: "Illustration · Water Station WS-01", observedAt: drinkAt },
    { key: "band", title: "Band · body signals", value: clinical ? `${scenario.heartRate} bpm · skin ${number(scenario.skin)} °C` : "Band active · good signal quality", tone: "recorded", source: "Illustration · Band TB-01", observedAt },
    { key: "kidneys", title: "Kidney risk prevention", value: factors ? `${factors} exposure factor(s) need attention` : "Routine prevention · exposure factors controlled", tone: factors ? "attention" : "recorded", source: "Illustration · heat and hydration context", observedAt },
    { key: "exposure", title: "Workload & recovery", value: `${scenario.worked}/${scenario.planned} work minutes recorded`, tone: "recorded", source: "Illustration · plan and shift report", observedAt },
  ]
  const estimates=coreTemperatureSeries(Array.from({length:180},(_,minute)=>75+(scenario.heartRate-75)*Math.min(1,minute/120)))
  const latest=estimates.at(-1)!
  const metrics:Record<BodyRegion,BodyMetric[]>={
    heat:[{label:"Peak WBGT",value:number(scenario.wbgt),unit:"°C",note:"Illustration · Station"},{label:"Intervals available",value:"8",unit:"/ 8"}],
    hydration:[{label:"Since visit",value:String(scenario.gap),unit:"min"},{label:"Target interval",value:String(scenario.target),unit:"min"},{label:"Visits recorded",value:missed ? "9" : "16",unit:"scan"}],
    band:[...(clinical ? [{label:"Heart rate",value:String(scenario.heartRate),unit:"bpm"},{label:"Skin temperature",value:number(scenario.skin),unit:"°C"},{label:"Estimated core temperature",value:number(latest.temperature),unit:"°C",note:"Buller 2013 · illustration"},{label:"Peak heart rate",value:String(scenario.heartRate),unit:"bpm"}] : []),{label:"PPG signal",value:"Good"},{label:"Battery",value:"78",unit:"%"},{label:"Consecutive samples",value:"360"},{label:"Last update",value:"13:40"}],
    kidneys:[{label:"Exposure needing review",value:String(factors),unit:"factors"},{label:"Verified exposure",value:"—",unit:"min / month"}],
    exposure:[{label:"Work recorded",value:String(scenario.worked),unit:"min"},{label:"Work allocation",value:String(scenario.planned),unit:"min"},{label:"Daily limit",value:String(scenario.cap),unit:"min"},{label:"Remaining allocation",value:String(scenario.planned-scenario.worked),unit:"min"}],
  }
  const explanations:Record<BodyRegion,string>={heat:"Ambient heat from the Station; review the work–rest allocation.",hydration:"Scans record visits, without measuring water volume.",band:clinical ? "Core temperature estimated from the per-minute heart-rate series; skin temperature is a separate reading. Buller 2013 model, not yet validated on site." : "Band device status. Physiological values are available to the Clinic.",kidneys:"Heat and drinking-gap context for preventive follow-up; kidney function requires a Clinic examination.",exposure:"Work duration compared with allocation and daily limit."}
  const actions:Record<BodyRegion,string>={heat:"Review the work–rest schedule.",hydration:missed ? "Confirm drinking access with the foreman." : "Continue the drinking-visit schedule.",band:"Check fitting and signal quality.",kidneys:factors ? "Review exposure and the need for a Clinic examination." : "Continue routine monitoring.",exposure:"Follow the remaining allocation and recovery breaks."}
  const signals:BodySignal[]=summaries.map(signal=>({...signal,metrics:metrics[signal.key],explanation:explanations[signal.key],action:actions[signal.key]}))
  return { signals, asOf, bandTrend:clinical ? estimates.map((estimate,minute)=>({minute,value:estimate.temperature})) : [], scenario: scenario.name, clinicalNote: undefined }
}

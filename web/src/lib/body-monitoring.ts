import { bandPhysiology, type BandReading } from "./band-physiology"
import { hasConsent, medicalProfileFor } from "./clinic"
import { managementOf } from "./management-state"
import { monthlyExposure } from "./exposure-review"
import { stationWbgt } from "./iot"
import { placementOf } from "./station-placement"
import type { AppState } from "./store-state"
import type { User } from "./types"

export type BodyRegion = "heat" | "hydration" | "band" | "kidneys" | "exposure"
export type SignalTone = "attention" | "recorded" | "unknown"
export interface BodyMetric { label: string; value: string; unit?: string; note?: string }
export interface BodySignal { metrics?: BodyMetric[]; key: BodyRegion; title: string; value: string; tone: SignalTone; explanation: string; source: string; observedAt?: string; action: string }

/** Authorized view model. A water visit is not an intake measurement, and no signal diagnoses kidney disease. */
export function bodyMonitoring(s: AppState, user: User, code: string, date: string, now=Date.now()) {
  const m=managementOf(s)
  if (!["ADMIN","HSE","KLINIK"].includes(user.role) || !m.workers.some(row=>row.kode===code)) return null
  const clinicalAccess=user.role==="KLINIK" || user.role==="ADMIN"
  const shift=m.shifts.find(row=>row.tanggal===date && row.workspace.pekerja.some(worker=>worker.kode===code))
  const plan=shift?.workspace.rencana.find(row=>row.pekerjaKode===code && !row.digantikan)
  const events=(shift?.personalTelemetry ?? []).filter(event=>event.pekerjaKode===code && Date.parse(event.observedAt)<=now).toSorted((a,b)=>Date.parse(b.observedAt)-Date.parse(a.observedAt))
  const today=new Date(now).toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"})
  const asOf=date===today ? now : events.length ? Date.parse(events[0].observedAt) : Date.parse(`${date}T16:00:00+07:00`)
  const coverage=events.find(event=>event.type==="WATER_COVERAGE")
  const water=events.find(event=>event.type==="WATER_VISIT")
  const band=events.find(event=>event.type==="BAND_READING")
  const waterConnected=coverage?.type==="WATER_COVERAGE" && coverage.online && asOf-Date.parse(coverage.observedAt)<=15*60000
  const target=Math.min(...(plan?.intervals.map(interval=>interval.drinkInterval ?? 30) ?? [30]))
  const lastDrink=water?.observedAt ?? (coverage?.type==="WATER_COVERAGE" ? coverage.coverageFrom : undefined)
  const gap=waterConnected && lastDrink ? Math.max(0,Math.floor((asOf-Date.parse(lastDrink))/60000)) : null
  const missed=gap!==null && gap>target*1.5
  const validHeat=plan?.intervals.filter(row=>row.isbb!==null && row.kualitas!=="KEDALUWARSA" && row.kualitas!=="TIDAK_TERSEDIA") ?? []
  const planPeak=validHeat.length ? Math.max(...validHeat.map(row=>row.isbb!)) : null
  const assignment=shift?.workspace.penugasan.find(row=>row.pekerjaKode===code) ?? (!shift ? m.assignments.find(row=>row.pekerjaKode===code) : undefined)
  const station=shift?.status!=="CLOSED" ? m.latestStationEvents?.filter(event=>(placementOf(s,event.deviceId)?.zonaKode ?? event.zone)===assignment?.zonaKode && Date.parse(event.receivedAt)<=now && new Date(event.receivedAt).toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"})===date).toSorted((a,b)=>Date.parse(b.receivedAt)-Date.parse(a.receivedAt))[0] : undefined
  const stationFresh=!!station && now-Date.parse(station.receivedAt)<=90000
  const peak=station ? stationWbgt(station,placementOf(s,station.deviceId)?.selisihGlobe ?? 0).isbb : planPeak
  const heatAttention=plan?.riskColour==="MERAH" || plan?.riskColour==="KUNING" || plan?.status==="BATASI_ATAU_PINDAHKAN"
  const baseline=shift?.readiness?.baselines.find(row=>row.pekerjaKode===code) ?? (!shift ? m.healthBaselines?.find(row=>row.pekerjaKode===code) : undefined)
  const clinical=clinicalAccess ? medicalProfileFor(s,user,code) : undefined
  const renalFactors=clinical ? [clinical.hipertensi && "Hypertension recorded",clinical.diabetes && "Diabetes recorded",clinical.riwayatPanas && "History of heat illness"].filter(Boolean) as string[] : []
  const healthFactor=plan?.alasan.some(reason=>reason.startsWith("Health factor present")) ?? false
  const checkin=clinicalAccess ? shift?.readiness?.checkins.find(row=>row.pekerjaKode===code) : undefined
  const exposure=monthlyExposure({...s,tanggal:date},user).find(row=>row.worker.kode===code)
  const bandAllowed=hasConsent(s,code,"BAND")
  const bandAssignment=shift?.bands?.find(row=>row.bandId===band?.deviceId && row.pekerjaKode===code && row.dipakaiPada && Date.parse(row.dipakaiPada)<=Date.parse(band!.observedAt) && (!row.dikembalikanPada || Date.parse(band!.observedAt)<=Date.parse(row.dikembalikanPada)))
  const bandFresh=band?.type==="BAND_READING" && asOf-Date.parse(band.observedAt)<=5*60000 && bandAllowed && !!bandAssignment
  const physiology=bandFresh && bandAssignment ? bandPhysiology(events.filter((event): event is BandReading=>event.type==="BAND_READING" && event.deviceId===bandAssignment.bandId && Date.parse(event.observedAt)>=Date.parse(bandAssignment.dipakaiPada!) && (!bandAssignment.dikembalikanPada || Date.parse(event.observedAt)<=Date.parse(bandAssignment.dikembalikanPada)))) : null
  const visits=events.filter(event=>event.type==="WATER_VISIT").length
  const number=(value:number)=>value.toFixed(1)
  const signals: BodySignal[]=[
    {key:"heat",title:"Heat exposure",value:peak===null ? "WBGT not available yet" : `${peak.toFixed(1)} °C WBGT`,tone:peak===null || (station && !stationFresh) ? "unknown" : heatAttention ? "attention" : "recorded",source:station ? `ACTUAL · ${station.deviceId} · ${assignment?.zonaKode}${stationFresh ? "" : " · expired"}` : plan ? `${plan.kualitas.replaceAll("_"," ")} · plan v${plan.version}` : "No plan yet",observedAt:station?.receivedAt,explanation:station ? "WBGT from Station readings in the worker's zone, calculated from wet bulb and air temperature. Plan peak and work allocation are shown separately." : peak===null ? "No heat data for this assignment yet." : "The plan's WBGT peak shows environmental heat, not body temperature. Check hourly work and rest allocation.",action:"Check Station updates and follow the HSE-approved work plan."},
    {key:"hydration",title:"Hydration & drinking points",value:gap===null ? "Drinking data not available yet" : `${gap} min since ${water ? "drink visit" : "monitoring started"}`,tone:gap===null ? "unknown" : missed ? "attention" : "recorded",source:coverage ? `${coverage.origin} · ${coverage.deviceId}` : "Water Station not linked to worker yet",observedAt:water?.observedAt ?? coverage?.observedAt,explanation:gap===null ? "Monitoring connection and drink visits matching the worker ID are not available or expired. Missing data does not prove the worker has drunk." : missed ? `Gap exceeds ${Math.round(target*1.5)} minutes against the plan target. This marks a gap between visits, not a water volume measurement or dehydration diagnosis.` : "Visit recorded. A card scan does not measure how much water was drunk or confirm hydration status.",action:missed ? "Foreman confirms condition and drinking access per shift instructions." : "Check Water Station visits and connection update time."},
    {key:"band",title:"Band · body signals",value:!bandFresh ? "No valid Band reading yet" : clinicalAccess && band?.type==="BAND_READING" ? `${band.heartRate} bpm · skin ${band.skinTemperature.toFixed(1)} °C` : band?.type==="BAND_READING" && band.quality==="LOW_SIGNAL" ? "Signal quality needs checking" : "Band reading recorded",tone:!bandFresh ? "unknown" : band?.type==="BAND_READING" && band.quality==="LOW_SIGNAL" ? "attention" : "recorded",source:bandFresh && band ? `${band.origin} · ${band.deviceId}` : !bandAllowed ? "Band consent not active" : "Reading not available or expired",observedAt:bandFresh ? band?.observedAt : undefined,explanation:"Signals must match the worker and the Band handover period. Skin temperature differs from core temperature; core temperature estimate not available yet. Physiological values are visible to Clinic and Admin with active consent.",action:"Check Band handover, consent, and connection quality."},
    {key:"kidneys",title:"Kidney risk prevention",value:renalFactors.length ? `${renalFactors.length} clinical ${renalFactors.length===1 ? "factor" : "factors"} recorded` : missed || heatAttention || healthFactor ? "Risk factors need review" : "Kidney function not assessed",tone:renalFactors.length || missed || heatAttention || healthFactor ? "attention" : "unknown",source:renalFactors.length ? "Clinic profile · active MCU consent" : "Exposure & hydration context",explanation:renalFactors.length ? renalFactors.join(" · ")+". This history and these signals do not show current kidney function." : "Heat, drinking gaps, and repeated exposure are prevention context. This marker does not locate damage or confirm kidney disease; kidney function requires a Clinic examination.",action:"Clinic reviews risk factors and the need for further examination."},
    {key:"exposure",title:"Load & recovery",value:plan ? `${plan.totalKerjaMenit}/${plan.batasHarianMenit} min planned` : "Plan not available yet",tone:plan ? "recorded" : "unknown",source:plan ? `Plan v${plan.version} · ${plan.persenAdaptasi}% adaptation` : "No assignment yet",explanation:`Planned duration differs from actual exposure. This month ${exposure?.verifiedMinutes ?? 0} min across ${exposure?.verifiedShifts ?? 0} ${exposure?.verifiedShifts===1 ? "shift" : "shifts"} have been verified; no kidney damage score is calculated.`,action:"Monitor the work–rest schedule and complete actual duration reports."},
  ]
  const metrics: Record<BodyRegion, BodyMetric[]>={
    heat:[{label:station ? "WBGT Station" : "Plan WBGT peak",value:peak===null ? "—" : number(peak),unit:"°C",note:station ? `ACTUAL · ${stationFresh ? "Station" : "expired"}` : plan ? ({TERUKUR:"Measured",REPLAY:"Replay",PRAKIRAAN_SAJA:"Forecast · not calibrated",KEDALUWARSA:"Expired",TIDAK_TERSEDIA:"Not available"})[plan.kualitas] : "Not available"},...(station ? [{label:"Air temperature",value:number(station.airC),unit:"°C"},{label:"Humidity",value:String(station.humidityPct),unit:"%"},{label:"Plan peak",value:planPeak===null ? "—" : number(planPeak),unit:"°C",note:plan?.kualitas.replaceAll("_"," ")}] : []),{label:"Intervals available",value:String(validHeat.length),unit:`/ ${plan?.intervals.length ?? 0}`}],
    hydration:[{label:"Since visit",value:gap===null ? "—" : String(gap),unit:"min"},{label:"Target interval",value:plan ? String(target) : "—",unit:"min"},{label:"Visits recorded",value:waterConnected || water ? String(visits) : "—",unit:"scan"}],
    band:[...(clinicalAccess && bandFresh && band?.type==="BAND_READING" ? [{label:"Heart rate",value:String(band.heartRate),unit:"bpm"},{label:"Skin temperature",value:number(band.skinTemperature),unit:"°C"},{label:"Estimated core temperature",value:physiology?.estimate ? number(physiology.estimate.temperature) : "—",unit:"°C",note:physiology?.estimate ? "Buller 2013 · pilot" : "Needs 30 consecutive minutes"},{label:"Peak heart rate",value:physiology ? String(physiology.peakHeartRate) : "—",unit:"bpm"}] : []),{label:"PPG signal",value:!bandFresh ? "—" : band?.type==="BAND_READING" && band.quality==="VALID" ? "Good" : "Weak"},{label:"Battery",value:bandFresh && band?.type==="BAND_READING" && band.batteryPercent!==undefined ? String(band.batteryPercent) : "—",unit:"%"},{label:"Consecutive samples",value:physiology ? String(physiology.samples) : "—"},{label:"Last update",value:bandFresh && band ? new Date(band.observedAt).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}) : "—"}],
    kidneys:[{label:"Exposures to review",value:plan || gap!==null ? String(Number(!!heatAttention)+Number(missed)+Number(healthFactor)) : "—",unit:"factors"},{label:"Verified exposure",value:String(exposure?.verifiedMinutes ?? 0),unit:"min / month"}],
    exposure:[{label:"Work allocation",value:plan ? String(plan.totalKerjaMenit) : "—",unit:"min"},{label:"Daily limit",value:plan ? String(plan.batasHarianMenit) : "—",unit:"min"},{label:"Adaptation",value:plan ? String(plan.persenAdaptasi) : "—",unit:"%"},{label:"Verified duration",value:String(exposure?.verifiedMinutes ?? 0),unit:"min / month"}],
  }
  for(const signal of signals) signal.metrics=metrics[signal.key]
  const bandSignal=signals.find(signal=>signal.key==="band")!
  if(clinicalAccess && physiology?.estimate) bandSignal.explanation="Core temperature estimate from per-minute mean heart rate, Buller 2013 model. Skin temperature is a separate reading. The pilot model is not yet validated on workers at this site."
  return {signals,asOf,bandTrend:clinicalAccess ? physiology?.trend ?? [] : [],clinicalNote:checkin ? `${checkin.kondisi==="BAIK" ? "Feeling well" : "Feeling unwell"}${checkin.keluhan.length ? ` · ${checkin.keluhan.join(", ")}` : ""}` : undefined,baselineStatus:baseline?.status}
}

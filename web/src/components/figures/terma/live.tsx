"use client"

import { OptionSelect } from "@/components/ui/option-select"
import { useState, type ReactNode } from "react"
import NumberFlow from "@number-flow/react"
import Link from "next/link"
import { ThermometerIcon } from "@phosphor-icons/react/dist/csr/Thermometer"
import { DropIcon } from "@phosphor-icons/react/dist/csr/Drop"
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat"
import { CpuIcon } from "@phosphor-icons/react/dist/csr/Cpu"
import { SquaresFourIcon } from "@phosphor-icons/react/dist/csr/SquaresFour"
import { PauseIcon } from "@phosphor-icons/react/dist/csr/Pause"
import { PlayIcon } from "@phosphor-icons/react/dist/csr/Play"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { useApp } from "@/lib/store"
import { ZONA } from "@/lib/config"
import { type DeviceSelection } from "@/lib/device-telemetry"
import { stationWbgt } from "@/lib/iot"
import { placementOf } from "@/lib/station-placement"
import { isRayaWaterDemo } from "@/lib/drink-monitor"
import { currentShift } from "@/lib/management-state"
import { WaterVisitLog } from "@/components/water-visit-log"
import { managementOf } from "@/lib/management-state"
import { useIotEvents } from "@/lib/use-iot-events"
import { DEVICE_ANCHORS } from "./generated-view"
import { InstrumentActivity, BandSignal } from "./activity"
import { useInstrumentLoop } from "./use-instrument-loop"
import { StationAnatomy, WetBulbInspection } from "./station-anatomy"

const controls = [
  { id: "all", label: "All devices", Icon: SquaresFourIcon },
  { id: "station", label: "Station", Icon: ThermometerIcon },
  { id: "water", label: "Water Station", Icon: DropIcon },
  { id: "band", label: "Band", Icon: HeartbeatIcon },
  { id: "gateway", label: "Gateway", Icon: CpuIcon },
] satisfies { id: DeviceSelection; label: string; Icon: typeof CpuIcon }[]

export function IotLive({ art, focused = false }: { art: ReactNode; focused?: boolean }) {
  const { state, user } = useApp()
  const [selection, select] = useState<DeviceSelection>(focused ? "station" : "all")
  const [inspectWetBulb, inspect] = useState(false)
  const [zone, setZone] = useState(state.penugasan[0]?.zonaKode ?? "COR_B")
  // The drawing animates; every number below comes from real device events (null = no reading yet).
  const { root, svg, paused, reducedMotion, toggle } = useInstrumentLoop(zone, selection, inspectWetBulb)
  const { events, connected } = useIotEvents()
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
  const station = events.findLast(event => event.type === "station" && (placementOf(state,event.deviceId)?.zonaKode ?? event.zone) === zone)
  const wbgt = station?.type === "station" ? stationWbgt(station, placementOf(state,station.deviceId)?.selisihGlobe ?? 0).isbb : null
  const taps = events.filter(event => event.type === "water" && new Date(event.receivedAt).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) === today)
  const lastTap = taps.at(-1)
  const visitor = lastTap?.type === "water" ? managementOf(state).workers.find(worker => isRayaWaterDemo(currentShift(state)) ? worker.kode === "RAYA001" : worker.kartuUid === lastTap.uid) : undefined
  const band = events.findLast(event => event.type === "band")
  const clinic = user?.role === "KLINIK" || user?.role === "ADMIN"
  const heartRate = clinic && band?.type === "band" ? band.heartRate : null
  const skin = clinic && band?.type === "band" ? band.skinC : null
  const wearer = band ? currentShiftWearer(state, band.deviceId) : undefined
  const last = events.at(-1)
  const updated = last ? new Date(last.receivedAt).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta" }) : ""
  const kinds = new Set(events.map(event => event.deviceId))
  const fixed = (value: number | null, digits = 1) => value === null ? "—" : value.toLocaleString("en-GB", { maximumFractionDigits: digits })
  const name = selection === "water" ? "Smart Water Station" : selection === "band" ? "TERMA Band" : selection === "gateway" ? "TERMA Gateway" : "TERMA Station"
  const readout = selection === "water" ? `${taps.length} RFID ${taps.length === 1 ? "visit" : "visits"}` : selection === "band" ? (band ? (clinic ? `${fixed(heartRate, 0)} bpm · ${fixed(skin)} °C` : "Reading received · values for Clinic") : "No Band reading yet") : selection === "gateway" ? `${events.length} ${events.length === 1 ? "message" : "messages"} received` : `WBGT ${fixed(wbgt)} °C`
  function choose(id: DeviceSelection) { select(id); inspect(false) }
  return <section ref={root} className="iso iot-workbench summon-panel" data-selected={selection} data-inspection={inspectWetBulb ? "wetbulb" : "assembly"} data-guide="iot-workbench" aria-labelledby="iot-bench-title">
    <header className="iot-bench-heading"><div><p className="eyebrow">FIELD DEVICES</p><h2 id="iot-bench-title">{focused ? "Station reads the participants' zone" : "Every reading, connected."}</h2><p>{focused ? "Check the zone and WBGT value. Save the reading through the Sensor task to use it in the shift plan." : "Station · Water Station · Band"}</p></div><span className="connected-note"><span className="status-dot text-primary" />{connected === false ? "IoT server disconnected" : connected ? "IoT server connected" : "Connecting…"}</span></header>
    {!focused && <div className="iot-controls" data-guide="device-controls" role="group" aria-label="Select device">{controls.map(control => <button key={control.id} aria-pressed={selection === control.id} onClick={() => choose(control.id)}><control.Icon size={16} weight={selection === control.id ? "fill" : "regular"} />{control.label}</button>)}</div>}
    <div className="iot-bench-layout"><figure className="iot-figure" aria-labelledby="iot-figure-caption">
      <div className="iot-figure-top"><span>FIG. 01</span>{selection === "station" ? <WetBulbInspection inspecting={inspectWetBulb} onInspect={() => inspect(value => !value)} /> : <span>TERMA / SITE 1</span>}</div>
      <svg ref={svg} className="iso-svg" viewBox="0 0 900 540" role="img" aria-label={inspectWetBulb ? "Natural wet bulb cutaway: a wet wick on the sensor in the air, with the wick end dipped into the reservoir water" : `TERMA device bench. ${selection === "all" ? "Station, Water Station, Band, and gateway" : name}`}>
        {art}
        <InstrumentActivity />
        <g className="iot-radio-rings" aria-hidden="true">{Object.entries(DEVICE_ANCHORS).map(([key, point]) => <circle key={key} data-signal={key} cx={point[0]} cy={point[1]} r="6" opacity=".2" />)}</g>
      </svg>
      <div className="iot-figure-bottom"><span>{inspectWetBulb ? "Reservoir & wet bulb wick cutaway" : focused ? "WBGT for the shift plan" : "Select a device to see details"}</span><div><output data-readout>{readout}</output><button onClick={toggle} aria-label={reducedMotion ? "Enable device animation" : paused ? "Resume device activity" : "Pause device activity"}>{reducedMotion || paused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}{reducedMotion ? "Enable animation" : paused ? "Resume" : "Pause"}</button></div></div>
      <figcaption id="iot-figure-caption" className="sr-only">The Station sends WBGT, the RFID reader logs drinking-water visits, and the Band sends heart rate and skin temperature to the gateway.</figcaption>
      {reducedMotion && <p className="iot-motion-preference">Motion follows your device settings. Choose Enable animation to turn it on.</p>}
    </figure>
    <aside className="iot-detail" aria-label="Device reading details"><div className="iot-detail-title"><p className="eyebrow">{selection === "all" ? "LATEST READING" : "DEVICE DETAILS"}</p><h3>{name}</h3><p>{selection === "water" ? `${lastTap?.deviceId ?? "Water Station"} · drinking-water point` : selection === "band" ? `${band?.deviceId ?? "Band"} · ${wearer?.nama ?? "not yet handed to a worker"}` : selection === "gateway" ? "terma-iot · site server" : `${station?.deviceId ?? "No Station yet"} · ${ZONA.find(item => item.kode === zone)?.nama}`}</p></div>
      {(selection === "all" || selection === "station") && <><Metric label="WBGT / ISBB" value={wbgt} unit="°C" hero /><div className="iot-metric-pair"><Metric label="Air temperature" value={station?.type === "station" ? station.airC : null} unit="°C" /><Metric label="Humidity" value={station?.type === "station" ? station.humidityPct : null} unit="% RH" /></div><label className="iot-zone-label" htmlFor="iot-zone">Station zone</label><OptionSelect id="iot-zone" value={zone} onValueChange={setZone} options={ZONA.map(item=>({value:item.kode,label:item.nama}))} /></>}
      {selection === "station" && <StationAnatomy />}
      {selection === "water" && <><Metric label="Visits today" value={taps.length} unit="tap" hero /><p className="iot-detail-copy">{lastTap?.type === "water" ? `${visitor?.nama ?? `Card ${lastTap.uid} not registered`} · last tap ${new Date(lastTap.receivedAt).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })}.` : "No card taps today."}</p><p className="iot-detail-footnote">A tap records a visit to the drinking point, not the water volume.</p></>}
      {selection === "band" && <><Metric label="Heart rate" value={heartRate} unit="bpm" hero /><div className="iot-metric-pair"><Metric label="Skin temperature" value={skin} unit="°C" /><Metric label="Last" value={band ? new Date(band.receivedAt).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }) : null} unit="" /></div><p className="iot-detail-copy">{clinic ? "The Band sends heart rate and skin temperature over WiFi every 10 seconds while worn." : "Heart rate and skin temperature values are visible to the Clinic only."}</p><BandSignal large /></>}
      {selection === "gateway" && <><Metric label="Messages received" value={events.length} unit="messages" hero /><div className="iot-metric-pair"><Metric label="Station" value={[...kinds].filter(id => events.some(event => event.deviceId === id && event.type === "station")).length} unit="unit" /><Metric label="Personal devices" value={[...kinds].filter(id => events.some(event => event.deviceId === id && event.type !== "station")).length} unit="unit" /></div><p className="iot-detail-copy">The terma-iot server receives Station readings, RFID visits, and Band data over WiFi.</p></>}
      <div className="iot-last-update"><span className="status-dot text-primary" /><span>{updated ? `Updated ${updated}` : "No device messages yet"}</span><span>{last ? `#${String(last.seq).padStart(4, "0")}` : ""}</span></div>
    </aside></div>
    {selection === "water" && <WaterVisitLog date={today} />}
    {!focused && <div className="iot-summary-strip"><button onClick={() => choose("station")}><ThermometerIcon size={17} /><span>Station <strong>{fixed(wbgt)} °C</strong></span></button><button onClick={() => choose("water")}><DropIcon size={17} /><span>Water Station <strong>{taps.length} {taps.length === 1 ? "visit" : "visits"}</strong></span></button><button onClick={() => choose("band")}><HeartbeatIcon size={17} /><span>Band <strong>{clinic ? `${fixed(heartRate, 0)} bpm` : band ? "active" : "—"}</strong></span><BandSignal /></button><Link href={state.management?.activeId ? `/shift/${state.management.activeId}` : "/ringkasan"}>Go to shift flow<ArrowUpRightIcon size={15} /></Link></div>}
  </section>
}

function Metric({ label, value, unit, hero = false }: { label: string; value: number | string | null; unit: string; hero?: boolean }) {
  return <dl className={hero ? "iot-metric iot-metric-hero" : "iot-metric"}><dt>{label}</dt><dd>{value === null ? "—" : typeof value === "string" ? value : <NumberFlow value={value} locales="en-GB" format={{ maximumFractionDigits: 1 }} />}<span>{unit}</span></dd></dl>
}

function currentShiftWearer(state: ReturnType<typeof useApp>["state"], bandId: string) {
  const shift = managementOf(state).shifts.find(row => row.id === managementOf(state).activeId)
  const code = shift?.bands?.find(row => row.bandId === bandId && row.dipakaiPada && !row.dikembalikanPada && !row.dibatalkanPada)?.pekerjaKode
  return code ? managementOf(state).workers.find(worker => worker.kode === code) : undefined
}

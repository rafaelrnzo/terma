import { ThermometerIcon } from "@phosphor-icons/react/dist/ssr/Thermometer"
import { DropIcon } from "@phosphor-icons/react/dist/ssr/Drop"
import { HeartbeatIcon } from "@phosphor-icons/react/dist/ssr/Heartbeat"

const devices = [
  { name: "TERMA Station", Icon: ThermometerIcon, placement: "ONE PER WORK ZONE", description: "Measures heat stress where workers are active, as the basis for the daily work plan.", specs: [["Measurement", "WBGT / ISBB · ±5 min"], ["Sensors", "Globe, wet bulb, temperature & RH"], ["Controller", "ESP32"], ["Connectivity", "Wi-Fi / 4G / LoRa"], ["Power", "Solar + battery"]] },
  { name: "Smart Water Station", Icon: DropIcon, placement: "AT DRINKING-WATER POINTS", description: "A card tap logs worker visits to the drinking point without needing a smartphone.", specs: [["Identification", "RFID / QR"], ["Output", "Worker ID & tap time"], ["Controller", "ESP32"], ["Connectivity", "Wi-Fi"], ["Feedback", "LED + buzzer"]] },
  { name: "TERMA Band", Icon: HeartbeatIcon, placement: "ROTATED BY RISK", description: "Upper-arm band for the few highest-risk workers. Estimates core temperature from the heart-rate series.", specs: [["Sensors", "PPG, skin temperature & motion"], ["Output", "Core temperature estimate"], ["Controller", "ESP32-C3 / nRF52"], ["Connectivity", "BLE to gateway"], ["Battery target", "One full shift"]] },
]

export function DeviceEcosystem() {
  return <div className="device-grid">{devices.map(device => <article key={device.name} className="summon-panel device-card"><div className="flex items-center justify-between gap-3"><span className="device-icon"><device.Icon size={24} weight="duotone" /></span><span className="connected-note"><span className="status-dot" />Proposed specification</span></div><p className="mt-5 text-xs font-medium tracking-wide text-muted-foreground">{device.placement}</p><h2>{device.name}</h2><p>{device.description}</p><dl className="device-specs">{device.specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></article>)}</div>
}

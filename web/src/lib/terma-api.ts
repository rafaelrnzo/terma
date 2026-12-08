import { JAM_SHIFT, ZONA } from "./config"
import { hasConsent } from "./clinic"
import { currentShift } from "./management-state"
import { validPersonalEvent, type PersonalDeviceEvent } from "./personal-telemetry"
import type { AppState } from "./store-state"
import type { PengukuranWBGT } from "./types"

/** TERMA server (VPS). Unset -> the app keeps using the deterministic local adapter. */
export const API_URL = (process.env.NEXT_PUBLIC_TERMA_API_URL ?? "").replace(/\/$/, "")
// ponytail: a read token in the browser bundle is a stopgap; replace with real sign-in before real workers wear Bands.
const READ_TOKEN = process.env.NEXT_PUBLIC_TERMA_READ_TOKEN ?? ""
export const apiEnabled = Boolean(API_URL && READ_TOKEN)

export type PacketKind = "station" | "water" | "band" | "gateway"
export interface Packet {
  device_id: string; lokasi: string; ts: string; kind: PacketKind
  zona?: string | null; wbgt?: number | null; air?: number | null; humidity?: number | null; kalibrasi?: string
  heartRate?: number; skinTemperature?: number; quality?: "VALID" | "LOW_SIGNAL"
  pekerja?: string // water point: worker code resolved from the RFID card by the gateway
}

export async function fetchDay(tanggal: string, kind: PacketKind): Promise<Packet[]> {
  const response = await fetch(`${API_URL}/telemetri?tanggal=${tanggal}&kind=${kind}`, { headers: { Authorization: `Bearer ${READ_TOKEN}` }, cache: "no-store", signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error(`TERMA API HTTP ${response.status}`)
  return response.json()
}

/** Live packets; EventSource reconnects by itself. Returns the cleanup. */
export function openStream(onPacket: (packet: Packet) => void) {
  const source = new EventSource(`${API_URL}/stream?token=${encodeURIComponent(READ_TOKEN)}`)
  source.onmessage = event => { try { onPacket(JSON.parse(event.data)) } catch { /* ignore malformed frame */ } }
  return () => source.close()
}

/** Asia/Jakarta (UTC+7, no DST) calendar date and hour of an ISO timestamp. */
export function wib(iso: string) {
  const shifted = new Date(Date.parse(iso) + 7 * 3600_000)
  return { tanggal: shifted.toISOString().slice(0, 10), jam: shifted.getUTCHours() }
}

/** One reading per zone and shift hour. Takes the hottest packet in the hour (fail-safe, not an average). */
export function toStationReadings(packets: Packet[], tanggal: string): PengukuranWBGT[] {
  const zones = new Set(ZONA.map(zone => zone.kode))
  const best = new Map<string, PengukuranWBGT>()
  for (const p of packets) {
    const { tanggal: day, jam } = wib(p.ts)
    if (p.kind !== "station" || typeof p.wbgt !== "number" || !Number.isFinite(p.wbgt) || !p.zona || !zones.has(p.zona) || day !== tanggal || !JAM_SHIFT.includes(jam)) continue
    const key = `${p.zona}:${jam}`
    if ((best.get(key)?.isbb ?? -Infinity) >= p.wbgt) continue
    best.set(key, { zonaKode: p.zona, tanggal, jamMulai: jam, isbb: Math.round(p.wbgt * 10) / 10, idAlat: p.device_id, pencatat: "TERMA Station", kalibrasi: p.kalibrasi ?? "Not reported by device", origin: "AKTUAL", waktuCatat: p.ts })
  }
  return [...best.values()]
}

/** Band/water packets the reducer will accept: worn Band with consent, known worker, current shift day, not future. */
export function toPersonalEvents(packets: Packet[], s: AppState, now = Date.now()): PersonalDeviceEvent[] {
  const shift = currentShift(s)
  if (!shift) return []
  const workers = new Set(s.pekerja.map(worker => worker.kode))
  const events: PersonalDeviceEvent[] = []
  for (const p of packets) {
    const at = Date.parse(p.ts)
    if (!Number.isFinite(at) || at > now + 60000 || wib(p.ts).tanggal !== shift.tanggal) continue
    const base = { id: `${p.device_id}:${p.ts}`, deviceId: p.device_id, observedAt: p.ts, origin: "AKTUAL" as const }
    let event: PersonalDeviceEvent | undefined
    if (p.kind === "water" && p.pekerja) event = { ...base, pekerjaKode: p.pekerja, type: "WATER_VISIT" }
    if (p.kind === "band") {
      const worn = shift.bands?.find(row => row.bandId === p.device_id && row.dipakaiPada && Date.parse(row.dipakaiPada) <= at && (!row.dikembalikanPada || at <= Date.parse(row.dikembalikanPada)))
      if (worn && hasConsent(s, worn.pekerjaKode, "BAND")) event = { ...base, pekerjaKode: worn.pekerjaKode, type: "BAND_READING", heartRate: p.heartRate ?? NaN, skinTemperature: p.skinTemperature ?? NaN, quality: p.quality ?? "VALID" }
    }
    if (event && workers.has(event.pekerjaKode) && validPersonalEvent(event)) events.push(event)
  }
  return events
}

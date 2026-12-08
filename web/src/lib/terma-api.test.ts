import { describe, expect, it } from "vitest"
import { ingestPersonalTelemetry } from "./personal-telemetry"
import { emptyWorkspaceState, reducer } from "./store"
import { toPersonalEvents, toStationReadings, wib, type Packet } from "./terma-api"
const date = "2026-11-06", now = Date.parse(`${date}T12:00:00+07:00`)
const station = (ts: string, wbgt: number, zona = "COR_B"): Packet => ({ device_id: "station-01", lokasi: "PROYEK1", kind: "station", ts, wbgt, zona })
function bandState() {
  let s = emptyWorkspaceState(date)
  s = reducer(s, { type: "SIMPAN_PEKERJA", input: { kode: "W01", nama: "W01", reguKode: "COR", tanggalMulai: date, tugasKode: "PEMERIKSAAN", zonaKode: "GUDANG", apd: "Standard" } })
  s = reducer(s, { type: "BUAT_SHIFT", tanggal: date, nama: "Shift QA", workerCodes: ["W01"] })
  s.management!.clinic = { consents: [{ pekerjaKode: "W01", jenis: "BAND", aktif: true, waktu: `${date}T07:00:00+07:00`, oleh: "x" }], profiles: [], followups: [] }
  s.management!.shifts[0].bands = [{ id: "a1", bandId: "band-01", pekerjaKode: "W01", ditugaskanPada: `${date}T07:00:00+07:00`, dipakaiPada: `${date}T08:00:00+07:00`, oleh: "x" }]
  return s
}

describe("TERMA API adapter", () => {
  it("reads timestamps in WIB", () => expect(wib("2026-11-06T17:30:00Z")).toEqual({ tanggal: "2026-11-07", jam: 0 }))

  it("keeps the hottest Station packet per zone and shift hour, dropping the rest", () => {
    const rows = toStationReadings([
      station(`${date}T12:05:00+07:00`, 29.4), station(`${date}T12:40:00+07:00`, 30.26), station(`${date}T12:50:00+07:00`, 29.9),
      station(`${date}T13:00:00+07:00`, 31),
      station(`${date}T06:00:00+07:00`, 40),            // outside shift hours
      station(`${date}T12:00:00+07:00`, 40, "MARS"),    // unknown zone
      station("2026-11-07T12:00:00+07:00", 40),         // other day
    ], date)
    expect(rows.map(r => [r.jamMulai, r.isbb, r.origin])).toEqual([[12, 30.3, "AKTUAL"], [13, 31, "AKTUAL"]])
  })

  it("maps only worn, consented Bands to their worker; the reducer accepts the batch", () => {
    const s = bandState()
    const band = (device: string, ts: string, heartRate = 96): Packet => ({ device_id: device, lokasi: "PROYEK1", kind: "band", ts, heartRate, skinTemperature: 34.6 })
    const events = toPersonalEvents([
      band("band-01", `${date}T11:00:00+07:00`),
      band("band-01", `${date}T07:30:00+07:00`),        // before it was worn
      band("band-99", `${date}T11:00:00+07:00`),        // not allocated
      band("band-01", `${date}T11:01:00+07:00`, 999),   // implausible
      band("band-01", `${date}T13:00:00+07:00`),        // future
      { device_id: "water-01", lokasi: "PROYEK1", kind: "water", ts: `${date}T11:10:00+07:00`, pekerja: "W01" },
      { device_id: "water-01", lokasi: "PROYEK1", kind: "water", ts: `${date}T11:20:00+07:00`, pekerja: "NOBODY" },
    ], s, now)
    expect(events.map(e => [e.type, e.pekerjaKode])).toEqual([["BAND_READING", "W01"], ["WATER_VISIT", "W01"]])
    expect(ingestPersonalTelemetry(s, events, now).notice?.tipe).toBe("ok")
    s.management!.clinic!.consents[0].aktif = false
    expect(toPersonalEvents([band("band-01", `${date}T11:00:00+07:00`)], s, now)).toEqual([])
  })
})

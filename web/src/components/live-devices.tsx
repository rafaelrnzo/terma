"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { currentShift, managementOf } from "@/lib/management-state"
import { isRayaWaterDemo } from "@/lib/drink-monitor"
import { placementOf } from "@/lib/station-placement"
import { stationWbgt, type IotEvent } from "@/lib/iot"
import { useIotEvents } from "@/lib/use-iot-events"
import { useApp } from "@/lib/store"

const KIND = { station: "TERMA Station", water: "Water Station", water_heartbeat: "Water Station", band: "TERMA Band" } as const
const ONLINE_MS = 90_000
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" })

/** Live view of what each physical device last sent to /api/iot. */
export function LiveDevices() {
  const { state, user } = useApp()
  const { events, connected } = useIotEvents()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [])
  const workers = managementOf(state).workers
  const demo = isRayaWaterDemo(currentShift(state))
  const devices = [...new Map(events.map(event => [event.deviceId, event])).keys()].sort()

  return <Card>
    <CardHeader>
      <CardTitle>Connected devices</CardTitle>
      <CardDescription>Live from devices · server {connected === null ? "connecting" : connected ? "connected" : "not connected"}.</CardDescription>
    </CardHeader>
    <CardContent>
      {connected === null ? <p className="text-sm text-muted-foreground">Connecting to the IoT server…</p>
        : connected === false ? <p className="text-sm text-muted-foreground">The IoT server cannot be reached yet. This page reconnects automatically once the IoT server is up.</p>
        : !devices.length ? <p className="text-sm text-muted-foreground">The IoT server is up but has not received device data yet. Check power, device internet connection, server address, and device key.</p>
        : <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{devices.map(id => {
          const own = events.filter(event => event.deviceId === id)
          const last = own.at(-1)!
          const online = now - Date.parse(last.receivedAt) <= ONLINE_MS
          return <li key={id} className="rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <div><p className="font-medium">{id}</p><p className="text-xs text-muted-foreground">{KIND[last.type]}</p></div>
              <Badge variant={online ? "riskGreen" : "kualitas"}>{online ? "Online" : "Not sending"}</Badge>
            </div>
            <p className="mt-3 text-sm">{detail(own, user?.role === "KLINIK" || user?.role === "ADMIN", workers, demo, placementOf(state, id)?.selisihGlobe ?? 0)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Last {time(last.receivedAt)} · {own.length} {own.length === 1 ? "message" : "messages"}</p>
          </li>
        })}</ul>}
    </CardContent>
  </Card>
}

function detail(own: IotEvent[], clinic: boolean, workers: { kode: string; nama: string; kartuUid?: string }[], demo: boolean, globeDelta: number) {
  const last = own.at(-1)!
  switch (last.type) {
    case "station": return `WBGT ${stationWbgt(last, globeDelta).isbb} °C · air ${last.airC} °C · RH ${last.humidityPct}% · wet bulb ${last.wetBulbC ?? "—"} °C`
    case "band": return clinic ? `Heart rate ${last.heartRate ?? "—"} bpm · skin ${last.skinC ?? "—"} °C` : "Reading received · values for Clinic only"
    case "water":
    case "water_heartbeat": {
      const tap = own.findLast(event => event.type === "water")
      if (tap?.type !== "water") return "Ready, no card tap yet"
      const worker = workers.find(row => demo ? row.kode === "RAYA001" : row.kartuUid === tap.uid)
      return `Last tap ${time(tap.receivedAt)}: ${worker ? worker.nama : `card ${tap.uid} not registered`}`
    }
  }
}

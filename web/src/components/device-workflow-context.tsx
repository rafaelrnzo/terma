"use client"
import Link from "next/link"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { Button } from "@/components/ui/button"
import { useApp } from "@/lib/store"
import { currentShift } from "@/lib/management-state"

export function DeviceWorkflowContext() {
  const {state,user}=useApp()
  const shift=currentShift(state)
  const measurements=user?.role==="HSE" || user?.role==="ADMIN" || user?.role==="PETUGAS_DATA"
  return <section className="monitor-context summon-panel mb-6" data-guide="device-context"><div><p className="eyebrow">DEVICE MONITORING</p><h2>{shift ? `Devices · ${shift.nama}` : "Site devices"}</h2><p>Station, Water Station and Band support monitoring. Planning readings are managed in the WBGT Readings module.</p></div><Button asChild variant="outline"><Link href={measurements ? "/pengukuran" : "/monitoring"}>{measurements ? "Manage WBGT readings" : "Crew monitoring"}<ArrowRightIcon /></Link></Button></section>
}

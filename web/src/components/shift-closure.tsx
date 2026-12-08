"use client"
import Link from "next/link"
import { ConfirmAction } from "@/components/confirm-action"
import { useApp } from "@/lib/store"
import { currentShift } from "@/lib/management-state"
import { workflow } from "@/lib/workflow"

export function ShiftClosure() {
  const {state,user,dispatch}=useApp()
  const shift=currentShift(state)
  if((user?.role!=="HSE" && user?.role!=="ADMIN") || shift?.status!=="ACTIVE")return null
  const verified=workflow(state,user)[5].selesai
  const bands=shift.bands?.filter(row=>row.dipakaiPada && !row.dikembalikanPada && !row.dibatalkanPada).length ?? 0
  return <section className="summon-panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5" data-guide="close-shift"><div><h2 className="font-semibold">Shift closure</h2><p className="mt-2 text-sm text-muted-foreground">{verified ? "All actions in the active plan have been verified." : "Verify all actions and the active plan version before closing the shift."}</p>{bands>0 && <p className="mt-2 text-sm">{bands} Band{bands===1?"":"s"} still in use. <Link href="/mandor" className="text-primary underline">Foreman records Band returns</Link>.</p>}</div><ConfirmAction label="Close shift" title="Close shift and lock the report?" description="The plan, execution and report will become read-only." disabled={!verified || bands>0} onConfirm={()=>dispatch({type:"TUTUP_SHIFT",shiftId:shift.id})} /></section>
}

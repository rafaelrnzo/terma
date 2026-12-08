"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ShiftWorkspace } from "@/components/shift-workspace"
import { Button } from "@/components/ui/button"
import { useApp } from "@/lib/store"
import { currentShift } from "@/lib/management-state"

export function ShiftPageClient({ id }: { id: string }) {
  const { state, user, ready, dispatch } = useApp()
  const target = state.management?.shifts.find(shift => shift.id === id)
  const accessible = target && (user?.role !== "MANDOR" || target.workspace.pekerja.some(worker => worker.reguKode === user.reguKode))
  useEffect(() => { if (ready && accessible) dispatch({ type: "BUKA_SHIFT", shiftId: id }) }, [ready, accessible, id, dispatch])
  if (!ready) return <p>Loading shift…</p>
  if (!accessible) return <div className="summon-panel p-6"><h1 className="text-xl font-semibold">Shift unavailable</h1><p className="my-4 text-sm text-muted-foreground">The shift was deleted or does not include your crew.</p><Button asChild variant="outline"><Link href="/ringkasan">Back to shift list</Link></Button></div>
  if (currentShift(state)?.id !== id) return <p>Opening shift…</p>
  return <ShiftWorkspace key={`${id}:${user?.id}`} />
}

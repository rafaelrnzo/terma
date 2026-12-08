"use client"
import { ConfirmAction } from "@/components/confirm-action"
import { useApp } from "@/lib/store"

/** Admin only: approve every data-use access and bring the site's data to its running state. */
export function AdminOperationalSetup() {
  const { user, dispatch } = useApp()
  if (user?.role !== "ADMIN") return null
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-secondary p-4">
    <p className="text-sm text-muted-foreground">Admin: approve all worker data access (MCU, medication, Band) and complete Station readings and shift history.</p>
    <ConfirmAction label="Approve all access" title="Approve all access?" description="MCU, medication and Band consent is enabled for all workers. Today's Station readings and shift history are completed without overwriting existing data, then P scores are recalculated." onConfirm={() => dispatch({ type: "SIAPKAN_OPERASIONAL" })} />
  </div>
}

import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ActionLifecycle, ActionStatus, DataOrigin, DataQuality, DeliveryStatus, RiskColour } from "@/lib/types"

const STATUS: Record<ActionStatus, { label: string; variant: "tersedia" | "adaptasi" | "tinjau" | "batasi" }> = {
  RENCANA_TERSEDIA: { label: "PLAN AVAILABLE", variant: "tersedia" },
  ADAPTASI_DIPERLUKAN: { label: "ACCLIMATISATION NEEDED", variant: "adaptasi" },
  TINJAU_HSE: { label: "HSE REVIEW", variant: "tinjau" },
  BATASI_ATAU_PINDAHKAN: { label: "LIMIT OR REASSIGN", variant: "batasi" },
}

/** Action status. Color is only a navigation aid; the label is always shown. Never a health status. */
export function StatusChip({ status, className }: { status: ActionStatus; className?: string }) {
  const s = STATUS[status]
  return (
    <Badge variant={s.variant} className={cn("font-semibold", className)} aria-label={`Action status: ${s.label}`}>
      {s.label}
    </Badge>
  )
}

const QUALITY: Record<DataQuality, { label: string; dot?: string; dashed?: boolean; warn?: boolean }> = {
  TERUKUR: { label: "MEASURED", dot: "bg-primary" },
  REPLAY: { label: "REPLAY", dot: "bg-heritage-moss" },
  PRAKIRAAN_SAJA: { label: "FORECAST ONLY", dashed: true },
  KEDALUWARSA: { label: "STALE", warn: true },
  TIDAK_TERSEDIA: { label: "UNAVAILABLE", dashed: true },
}

/** Data quality, a separate axis from the action status. Neutral styling by design. */
export function QualityBadge({ kualitas, className }: { kualitas: DataQuality; className?: string }) {
  const q = QUALITY[kualitas]
  return (
    <Badge
      variant="kualitas"
      className={cn("shrink-0 whitespace-nowrap", q.dashed && "border-dashed", q.warn && "text-destructive", className)}
      aria-label={`Data quality: ${q.label}`}
    >
      {q.dot && <span className={cn("size-1.5 rounded-full", q.dot)} aria-hidden />}
      {q.label}
    </Badge>
  )
}

export function OriginBadge({ origin }: { origin: DataOrigin }) {
  return (
    <Badge variant="outline" className="shrink-0 whitespace-nowrap rounded-sm text-xs text-muted-foreground">
      {origin}
    </Badge>
  )
}

const LIFECYCLE: Record<ActionLifecycle, string> = {
  DIBUAT: "CREATED",
  DISAMPAIKAN: "DELIVERED",
  DIAKUI: "ACKNOWLEDGED",
  TINDAKAN_DILAPORKAN: "ACTION REPORTED",
  TERVERIFIKASI: "VERIFIED",
  BELUM_SELESAI: "NOT COMPLETED",
}

export function LifecycleBadge({ status }: { status: ActionLifecycle }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-sm",
        status === "TERVERIFIKASI" && "border-primary text-primary",
        status === "BELUM_SELESAI" && "border-destructive text-destructive",
      )}
    >
      {LIFECYCLE[status]}
    </Badge>
  )
}

export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  return (
    <Badge variant="outline" className={cn("rounded-sm", status === "GAGAL" && "border-destructive text-destructive")}>
      {status === "DIBAGIKAN_MANUAL" ? "SHARED MANUALLY" : status === "GAGAL" ? "FAILED · not delivered" : "SENT"}
    </Badge>
  )
}

export function RiskBadge({ colour }: { colour: RiskColour }) {
  const label = { HIJAU: "Green", KUNING: "Yellow", MERAH: "Red", DATA_KURANG: "Insufficient data" }
  return <Badge variant={colour === "MERAH" ? "riskRed" : colour === "KUNING" ? "riskYellow" : colour === "HIJAU" ? "riskGreen" : "outline"}>{label[colour]}</Badge>
}

export function ReviewStateBadge({ state, label }: { state: "pending" | "reviewed" | "approved"; label?: string }) {
  const Icon = state === "approved" ? SealCheckIcon : state === "reviewed" ? CheckIcon : ClockIcon
  const text = label ?? (state === "approved" ? "Approved" : state === "reviewed" ? "Reviewed" : "Not yet reviewed")
  return <Badge variant="outline" className={state === "pending" ? "text-muted-foreground" : "border-success/30 bg-success/10 text-success"}><Icon weight={state === "approved" ? "fill" : "regular"} aria-hidden />{text}</Badge>
}

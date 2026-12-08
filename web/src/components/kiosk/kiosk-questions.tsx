"use client"

import { useState } from "react"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft"
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle"
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat"
import { Button } from "@/components/ui/button"
import type { BodyCondition, BodyComplaint } from "@/lib/worker-readiness"

const reasons: BodyComplaint[] = ["Fever", "Diarrhoea/vomiting", "Lack of sleep", "Other"]

export function KioskQuestions({ onSave, onBack }: { onSave: (condition: BodyCondition, complaints: BodyComplaint[]) => void; onBack?: () => void }) {
  const [unwell,setUnwell] = useState(false)
  return <div className="space-y-5">
    <p className="kiosk-device-note">Answers are only visible to the Clinic. The foreman sees the status and work guidance.</p>
    {unwell ? <><h2 className="text-lg font-semibold">How are you feeling?</h2><div className="grid grid-cols-2 gap-3">{reasons.map(reason=><Button key={reason} variant="outline" className="h-24 whitespace-normal text-base" onClick={()=>onSave("ADA_KELUHAN",[reason])}>{reason}</Button>)}</div><Button variant="ghost" onClick={()=>setUnwell(false)}><ArrowLeftIcon />Back to condition</Button></> : <div className="grid grid-cols-2 gap-4"><Button className="h-36 flex-col gap-3 whitespace-normal text-base" onClick={()=>onSave("BAIK",[])}><CheckCircleIcon className="size-8" aria-hidden />Yes, I feel well</Button><Button variant="outline" className="h-36 flex-col gap-3 whitespace-normal text-base" onClick={()=>setUnwell(true)}><HeartbeatIcon className="size-8" aria-hidden />Not feeling well</Button></div>}
    {onBack && <Button type="button" variant="ghost" onClick={onBack}><ArrowLeftIcon />Change worker</Button>}
  </div>
}

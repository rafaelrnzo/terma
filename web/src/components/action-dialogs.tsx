"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useApp } from "@/lib/store"
import type { Tindakan } from "@/lib/types"

export function LaporDialog({ t }: { t: Tindakan }) {
  const { dispatch, user } = useApp()
  const [open, setOpen] = useState(false)
  const [dijalankan, setDijalankan] = useState(t.dijalankan ?? true)
  const [pelaksana, setPelaksana] = useState(t.pelaksana ?? user?.nama ?? "")
  const [waktu, setWaktu] = useState(t.waktuTindakan ?? "08:05")
  const [menit, setMenit] = useState(String(t.menitDilaporkan ?? t.menitDirencanakan))
  const [alasan, setAlasan] = useState(t.alasanTidakDijalankan ?? "")
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">{t.status === "BELUM_SELESAI" ? "Fix report" : t.status === "TINDAKAN_DILAPORKAN" ? "Update report" : "Record action"}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record action</DialogTitle>
          <DialogDescription>{t.deskripsi}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <fieldset className="flex gap-4 text-sm">
            <legend className="mb-1 text-sm font-medium">Was the action carried out?</legend>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-input px-3"><input type="radio" name="jalan" className="accent-primary" checked={dijalankan} onChange={() => setDijalankan(true)} /> Yes</label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-input px-3"><input type="radio" name="jalan" className="accent-primary" checked={!dijalankan} onChange={() => setDijalankan(false)} /> No</label>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="pl">Carried out by</Label>
              <Input id="pl" value={pelaksana} onChange={(e) => setPelaksana(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wk">Time</Label>
              <Input id="wk" type="time" value={waktu} onChange={(e) => setWaktu(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="mn">Reported heat-exposure minutes</Label>
            <Input id="mn" type="number" min={0} max={480} value={menit} onChange={(e) => setMenit(e.target.value)} />
            <p className="text-xs text-muted-foreground">Plan: {t.menitDirencanakan} min. Reports do not change the plan limit.</p>
          </div>
          <p className="rounded-md border bg-secondary p-3 text-xs">For safety only, not for performance or pay assessment.</p>
          {!dijalankan && (
            <div className="space-y-1">
              <Label htmlFor="al">Reason not carried out (required)</Label>
              <Textarea id="al" value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="e.g. no replacement staff, rest area full" />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              dispatch({ type: "LAPOR", tindakanId: t.id, dijalankan, pelaksana, waktu, menit: Math.max(0, Number(menit) || 0), alasan })
              if (dijalankan || alasan.trim()) setOpen(false)
            }}
          >
            Save report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function VerifikasiDialog({ t }: { t: Tindakan }) {
  const { dispatch } = useApp()
  const [open, setOpen] = useState(false)
  const [menit, setMenit] = useState(String(t.menitDilaporkan ?? 0))
  const kirim = (hasil: "TERVERIFIKASI" | "BELUM_SELESAI") => {
    dispatch({ type: "VERIFIKASI", tindakanId: t.id, hasil, menit: Math.max(0, Number(menit) || 0) })
    setOpen(false)
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">Verify</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verify action</DialogTitle>
          <DialogDescription>
            {t.dijalankan ? `Reported carried out by ${t.pelaksana} at ${t.waktuTindakan}.` : `Reported not carried out: ${t.alasanTidakDijalankan}`} Verification
            is an administrative check, not a physiological measurement.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="mv">HSE-verified exposure minutes</Label>
          <Input id="mv" type="number" min={0} max={480} value={menit} onChange={(e) => setMenit(e.target.value)} />
          <p className="text-xs text-muted-foreground">Planned {t.menitDirencanakan} · reported {t.menitDilaporkan ?? "Not yet available"}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => kirim("BELUM_SELESAI")}>Mark incomplete</Button>
          <Button onClick={() => kirim("TERVERIFIKASI")}>Verified</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

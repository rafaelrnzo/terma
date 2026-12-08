"use client"

import { ShiftClosure } from "@/components/shift-closure"
import { LaporDialog, VerifikasiDialog } from "@/components/action-dialogs"
import { useState } from "react"
import { MagnifyingGlassIcon as Search } from "@phosphor-icons/react/dist/csr/MagnifyingGlass"
import { PageHeader, WorkflowEmpty } from "@/components/app-shell"
import { RoleHint } from "@/components/role-hint"
import { LifecycleBadge } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OptionSelect } from "@/components/ui/option-select"
import { REGU } from "@/lib/config"
import { kelompokTindakan, cocokPencarianTindakan, FILTER_TINDAKAN } from "@/lib/tindak-lanjut"
import { useApp, useIzin } from "@/lib/store"
import type { Tindakan } from "@/lib/types"

export default function TindakanPage() {
  const { state, user } = useApp()
  const izin = useIzin()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("SEMUA")
  const idsTanggal = new Set(state.rencana.filter((r) => r.tanggal === state.tanggal).map((r) => r.id))
  const dibatalkan = new Set(state.rencana.filter((r) => r.digantikan).map((r) => r.id))
  const milikTanggal = state.tindakan.filter((t) => idsTanggal.has(t.rencanaId))
  const daftar = user?.role === "MANDOR" ? milikTanggal.filter((t) => t.reguKode === user.reguKode) : milikTanggal
  const kelompok = (t: Tindakan) => kelompokTindakan(t, dibatalkan.has(t.rencanaId))
  const nama = (t: Tindakan) => state.pekerja.find((p) => p.kode === t.pekerjaKode)?.nama ?? t.pekerjaKode
  const hasil = daftar.filter((t) => (filter === "SEMUA" || kelompok(t) === filter) && cocokPencarianTindakan(t, nama(t), query))
  const reset = () => { setQuery(""); setFilter("SEMUA") }

  return <>
    <PageHeader context title={user?.role === "MANDOR" ? "Crew execution" : "Execution & verification"} summary="Foreman reports and HSE verification results." />
    <RoleHint peran={user?.role === "HSE" ? ["HSE"] : ["MANDOR"]} />

    {daftar.length === 0 ? <WorkflowEmpty title="No actions for this shift yet" href="/rencana" label="Open plans & approval">Actions are created when HSE approves a plan. Once the instruction is acknowledged, the foreman can record its execution.</WorkflowEmpty> : <>
      <section data-guide="execution" className="accent-summary mb-6 rounded-xl bg-[image:var(--panel-accent)] p-6" aria-label="Follow-up summary">
        <dl className="grid grid-cols-3 gap-4">
          {[["All actions", daftar.length], ["Needs verification", daftar.filter((t) => kelompok(t) === "VERIFIKASI").length], ["Verified", daftar.filter((t) => kelompok(t) === "TERVERIFIKASI").length]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-2 font-heading text-3xl font-medium tabular-nums">{value}</dd></div>)}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">Scope: {user?.role === "MANDOR" ? REGU.find((g) => g.kode === user.reguKode)?.nama : "site"} · {state.tanggal}.</p>
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Shift follow-up</CardTitle>
          <CardDescription>Plans, reports, and verification results in minutes.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="no-print mb-5 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <div className="space-y-2"><Label htmlFor="cari-tindakan">Search actions</Label><div className="relative"><Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden /><Input id="cari-tindakan" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Worker name, ID, or action" className="pl-9" /></div></div>
            <div className="space-y-2"><Label htmlFor="filter-tindakan">Follow-up status</Label><OptionSelect id="filter-tindakan" value={filter} onValueChange={setFilter} options={FILTER_TINDAKAN} searchPlaceholder="Search action status…" /></div>
          </div>
          <p role="status" className="mb-4 text-xs text-muted-foreground">{hasil.length} of {daftar.length} {daftar.length === 1 ? "action" : "actions"} shown{filter !== "SEMUA" || query.trim() ? " · results filtered" : ""}.</p>
          {hasil.length === 0 && <div className="space-y-3 border-t py-8"><h3 className="font-heading text-lg font-semibold">No matching actions</h3><p className="text-sm text-muted-foreground">Try another name or ID, or show all statuses.</p><Button variant="outline" onClick={reset}>Reset search & filter</Button></div>}
          <div className="divide-y">
            {hasil.map((t) => <article key={t.id} className="py-6 first:pt-0 last:pb-0" aria-label={`Action for ${nama(t)}`}>
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-3"><h3 className="font-heading text-lg font-semibold">{nama(t)}</h3><LifecycleBadge status={t.status} /></div>
                  <p className="mb-3 text-xs text-muted-foreground">{REGU.find((g) => g.kode === t.reguKode)?.nama} · {t.id}</p>
                  <p className="max-w-prose text-sm leading-relaxed">{t.deskripsi}</p>
                  {dibatalkan.has(t.rencanaId) && <p className="mt-2 text-sm text-status-adaptasi">The plan has been replaced by a new version: this action was cancelled due to the plan change.</p>}
                  {["TINDAKAN_DILAPORKAN", "TERVERIFIKASI", "BELUM_SELESAI"].includes(t.status) && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.dijalankan ? `Carried out by ${t.pelaksana} at ${t.waktuTindakan}` : `Not carried out: ${t.alasanTidakDijalankan}`}{t.pemeriksa && ` · checked by ${t.pemeriksa}`}</p>}
                </div>
                <div className="space-y-4">
                  <dl className="grid grid-cols-3 gap-2 rounded-md bg-background p-3">
                    {[["Planned", t.menitDirencanakan], ["Reported", t.menitDilaporkan], ["Verified", t.menitDiverifikasi]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`mt-1 font-heading font-medium tabular-nums ${value !== undefined ? "text-xl" : "text-sm"}`}>{value ?? "Not available yet"}<span className="ml-1 text-xs font-normal text-muted-foreground">{value !== undefined ? "min" : ""}</span></dd></div>)}
                  </dl>
                  <div className="no-print flex flex-wrap items-center gap-2 xl:justify-end">
                    {izin("LAPOR_TINDAKAN", t.reguKode) && ["DIAKUI", "TINDAKAN_DILAPORKAN", "BELUM_SELESAI"].includes(t.status) && !dibatalkan.has(t.rencanaId) && <LaporDialog t={t} />}
                    {izin("VERIFIKASI") && t.status === "TINDAKAN_DILAPORKAN" && !dibatalkan.has(t.rencanaId) && <VerifikasiDialog t={t} />}
                    {t.status === "DIBUAT" && !dibatalkan.has(t.rencanaId) && <span className="text-xs text-muted-foreground">Awaiting message</span>}
                    {t.status === "DISAMPAIKAN" && !dibatalkan.has(t.rencanaId) && <span className="text-xs text-muted-foreground">Awaiting acknowledgement</span>}
                  </div>
                </div>
              </div>
            </article>)}
          </div>
        </CardContent>
      </Card>
    </>}
    <ShiftClosure />
  </>
}

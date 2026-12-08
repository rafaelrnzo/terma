"use client"
import { useParams, useSearchParams } from "next/navigation"

import dynamic from "next/dynamic"
import { ModuleTabs } from "@/components/module-tabs"
import Link from "next/link"
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { PageHeader, WorkflowEmpty } from "@/components/app-shell"
import { LifecycleBadge, OriginBadge } from "@/components/status"
import { RencanaCard } from "@/components/rencana-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { lingkupPekerja } from "@/lib/access"
import { REGU, TUGAS, USERS, ZONA } from "@/lib/config"
import { kandidatUntuk, rencanaAktif, useApp } from "@/lib/store"
import { tanggalLabel } from "@/lib/workspace"

const WorkerPlanInsights = dynamic(() => import("@/components/worker-plan-insights").then(module => module.WorkerPlanInsights), { loading: () => <div className="summon-panel p-6" role="status"><h2>Exposure analysis</h2><div className="skeleton-value mt-5 h-56" /></div> })

export function WorkerPlanPage() {
  const { kode } = useParams<{ kode: string }>()
  const tab = useSearchParams().get("tab")
  const { state, user } = useApp()
  if (!user) return null
  const worker = lingkupPekerja(user, state.pekerja).find(p => p.kode === kode)
  if (!worker) return <><PageHeader title="Profile not available" /><WorkflowEmpty title="Worker not found in your scope" href="/impor" label="Back to directory">Check the worker ID or use an authorised role. Identities of workers outside your crew are not shown.</WorkflowEmpty></>
  const assignment = state.penugasan.find(a => a.pekerjaKode === kode)
  const crew = REGU.find(g => g.kode === worker.reguKode)
  const confirmation = state.konfirmasi.find(k => k.pekerjaKode === kode)
  const candidate = kandidatUntuk(state, worker)
  const plan = rencanaAktif(state).find(r => r.pekerjaKode === kode)
  const actions = state.tindakan.filter(t => t.rencanaId === plan?.id)
  const attendance = state.kehadiran.filter(k => k.pekerjaKode === kode && k.tanggal <= state.tanggal).sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 14)
  return <>
    <PageHeader title={worker.nama} summary={`${worker.kode} · ${crew?.nama} · Joined ${tanggalLabel(worker.tanggalMulai)}`} />
    <ModuleTabs label="Worker plan" active={tab === "analisis" ? "analisis" : "rencana"} tabs={[{key:"rencana",label:"Work plan",href:`/pekerja/${encodeURIComponent(kode)}`},{key:"analisis",label:"Exposure analysis",href:`/pekerja/${encodeURIComponent(kode)}?tab=analisis`}]} />
    <div className="module-panel" key={tab}>{tab === "analisis" ? <WorkerPlanInsights code={kode} /> : <>

    <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card><CardHeader><CardTitle>Assignment & supervisor</CardTitle></CardHeader><CardContent><dl className="grid grid-cols-2 gap-x-5 gap-y-5 text-sm">
        <Field label="Task" value={TUGAS.find(t => t.kode === assignment?.tugasKode)?.nama ?? "None yet"} />
        <Field label="Work zone" value={ZONA.find(z => z.kode === assignment?.zonaKode)?.nama ?? "None yet"} />
        <Field label="Foreman" value={USERS.find(u => u.id === crew?.mandorId)?.nama ?? "Not yet assigned"} />
        <Field label="APD" value={assignment?.apd ?? "Not yet recorded"} />
      </dl><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><OriginBadge origin={worker.origin} /><Button asChild variant="outline"><Link href={`/regu/${worker.reguKode.toLowerCase()}`}>View crew<ArrowRight aria-hidden /></Link></Button></div></CardContent></Card>
      <Card><CardHeader><CardTitle>Adaptation history</CardTitle></CardHeader><CardContent className="space-y-3 text-sm"><p>{candidate.keterangan}</p><p className="text-muted-foreground">{confirmation ? `Confirmed by ${confirmation.dikonfirmasiOleh} · ${confirmation.profil === "NORMAL" ? "Normal profile" : "Adaptation day " + confirmation.hariAdaptasi}` : "No history confirmation by HSE yet."}</p><p>{attendance.filter(a => a.status === "HADIR").length} present out of the last {attendance.length} {attendance.length === 1 ? "record" : "records"}.</p><p className="text-xs text-muted-foreground">Attendance is not proof of heat exposure duration.</p><Button asChild variant="outline"><Link href="/rencana?tab=adaptasi">Review adaptation<ArrowRight aria-hidden /></Link></Button></CardContent></Card>
    </div>
    <section id="rencana" className="scroll-mt-6" aria-label="Worker plan"><h2 className="mb-4 font-heading text-xl font-semibold">Plan for {tanggalLabel(state.tanggal)}</h2>{plan ? <RencanaCard r={plan} mode={user.role === "MANDOR" ? "mandor" : "hse"} /> : <WorkflowEmpty title="No plan for this date yet" href="/rencana" label="Open work plans">Check the active date and data completeness before calculating plans.</WorkflowEmpty>}</section>

    <Card className="mt-6"><CardHeader><CardTitle>Worker follow-up</CardTitle></CardHeader><CardContent className="space-y-4">{actions.length ? actions.map(t => <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 text-sm"><p className="max-w-prose">{t.deskripsi}</p><LifecycleBadge status={t.status} /></div>) : <p className="text-sm text-muted-foreground">Actions are created after the plan is approved and instructions are shared.</p>}<Button asChild variant="outline"><Link href="/tindakan">Open actions & verification<ArrowRight aria-hidden /></Link></Button></CardContent></Card>
    </>}</div>
  </>
}

function Field({ label, value }: { label: string; value: string }) { return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div> }

"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass"
import { UsersThreeIcon } from "@phosphor-icons/react/dist/csr/UsersThree"
import { Input } from "@/components/ui/input"
import { QualityBadge, StatusChip } from "@/components/status"
import { lingkupPekerja } from "@/lib/access"
import { rencanaAktif, useApp } from "@/lib/store"
import { ZONA } from "@/lib/config"

export function ShiftWorkers() {
  const { state, user } = useApp()
  const [query, setQuery] = useState("")
  if (!user) return null
  const workers = lingkupPekerja(user, state.pekerja)
  const plans = rencanaAktif(state)
  const filtered = workers.filter(worker => `${worker.nama} ${worker.kode} ${worker.reguKode}`.toLowerCase().includes(query.toLowerCase()))
  return <section className="summon-panel mt-6" aria-labelledby="workers-title">
    <div className="panel-heading"><div><h2 id="workers-title">One worker, one plan.</h2><p>Actions, data sources, and approvals in one view.</p></div><Link href="/rencana" className="panel-link">All plans<ArrowUpRightIcon size={14} /></Link></div>
    <div className="worker-toolbar"><span className="flex items-center gap-2 text-xs text-muted-foreground"><UsersThreeIcon size={16} />{workers.length} {workers.length === 1 ? "worker" : "workers"} in scope</span><div className="relative"><MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-2.5 text-muted-foreground" size={16} /><Input aria-label="Search workers in summary" placeholder="Search worker name or ID…" className="pl-9" value={query} onChange={event => setQuery(event.target.value)} /></div></div>
    <div className="table-scroll" role="region" aria-label="Plans per worker" tabIndex={0}><table className="worker-table"><thead><tr><th>Worker</th><th>Work zone</th><th>Action status</th><th>Daily limit</th><th>Source</th><th>Approval</th></tr></thead><tbody>{filtered.map(worker => {
      const plan = plans.find(item => item.pekerjaKode === worker.kode)
      return <tr key={worker.kode}><td><Link className="worker-identity" href={`/pekerja/${worker.kode}`}><span className="worker-avatar">{worker.nama.slice(0, 2).toUpperCase()}</span><span><strong>{worker.nama}</strong><small>{worker.kode} · {worker.reguKode}</small></span></Link></td><td className="whitespace-nowrap text-muted-foreground">{ZONA.find(zone => zone.kode === plan?.zonaKode)?.nama.replace("Zone ", "").split(" (")[0] ?? "Not yet assigned"}</td><td>{plan ? <StatusChip status={plan.status} /> : "Not yet calculated"}</td><td className="whitespace-nowrap tabular-nums">{plan ? `${plan.batasHarianMenit} min` : "—"}</td><td>{plan ? <QualityBadge kualitas={plan.kualitas} /> : "—"}</td><td className="whitespace-nowrap"><span className={plan?.disetujuiOleh ? "tone-success" : "text-muted-foreground"}>{plan?.disetujuiOleh ? "Approved by HSE" : "Awaiting HSE"}</span></td></tr>
    })}</tbody></table></div>
    {!filtered.length && <div className="page-empty"><p>{workers.length ? "No workers match your search." : "No workers in this scope yet."}</p></div>}
  </section>
}

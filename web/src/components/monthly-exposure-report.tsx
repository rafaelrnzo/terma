"use client"

import Link from "next/link"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight"
import { ClockIcon } from "@phosphor-icons/react/dist/csr/Clock"
import { monthlyExposure } from "@/lib/exposure-review"
import { useApp } from "@/lib/store"

export function MonthlyExposureReport() {
  const { state, user } = useApp()
  if (!user) return null
  const rows = monthlyExposure(state, user)
  const total = rows.reduce((sum, row) => sum + row.verifiedMinutes, 0)
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(state.tanggal + "T00:00:00Z"))
  return <>

    <p className="eyebrow"><ClockIcon size={16} />PERIOD {month.toUpperCase()} · {user.role === "MANDOR" ? `CREW ${user.reguKode}` : "ALL SITES"}</p>
    <div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="summon-panel p-5"><p className="metric-label">Verified exposure</p><p className="metric-value">{total.toLocaleString("en-GB")}<span>minutes</span></p></div><div className="summon-panel p-5"><p className="metric-label">Workers with verification</p><p className="metric-value">{rows.filter(row => row.verifiedShifts > 0).length}<span>/ {rows.length}</span></p></div><div className="summon-panel p-5"><p className="metric-label">Verified shifts</p><p className="metric-value">{rows.reduce((sum,row)=>sum+row.verifiedShifts,0)}<span>worker records</span></p></div></div>
    <section className="summon-panel"><div className="panel-heading"><div><h2>Exposure history per worker</h2><p>Heat dose & kidney referral: Clinic.</p></div><Link href="/tindakan" className="panel-link">Verify execution<ArrowUpRightIcon size={14} /></Link></div><div className="table-scroll" role="region" aria-label="Monthly exposure recap" tabIndex={0}><table className="worker-table"><thead><tr><th>Worker</th><th>Crew</th><th>Verified shifts</th><th>Verified duration</th><th>Follow-up</th></tr></thead><tbody>{rows.map(row => <tr key={row.worker.kode}><td><Link href={["HSE","KLINIK","ADMIN"].includes(user.role) ? `/pemantauan/${row.worker.kode}?tanggal=${state.tanggal}` : `/pekerja/${row.worker.kode}`} className="font-medium">{row.worker.nama}</Link></td><td>{row.worker.reguKode}</td><td className="tabular-nums">{row.verifiedShifts}</td><td className="whitespace-nowrap tabular-nums">{row.verifiedShifts ? `${row.verifiedMinutes} min` : "Not yet verified"}</td><td><Link href={["HSE","KLINIK","ADMIN"].includes(user.role) ? `/pemantauan/${row.worker.kode}?tanggal=${state.tanggal}` : `/pekerja/${row.worker.kode}?tab=analisis`} className="panel-link">Review exposure<ArrowUpRightIcon size={13} /></Link></td></tr>)}</tbody></table></div>{!rows.length && <div className="page-empty">No workers in your scope yet.</div>}</section>

  </>
}

import { acclHistorySuggestion } from "./accl-history"
import { calculatePaperPlan, PAPER_RULES, ruleLabel } from "./paper-rules"
import { currentShift } from "./management-state"
import { ATURAN_FIXTURE, LOKASI, REGU, TUGAS } from "./config"
import { deteksiKandidat, hitungRencana, namaZona, rentangJam } from "./rules"
import { audit, now } from "./store-utils"
import type { AppState } from "./store-state"
import type { Pekerja, Rencana } from "./types"

export function kandidatUntuk(s: AppState, p: Pekerja) {
  const paper=currentShift(s)?.calculationVersion === "PDF_V0"
  const candidate=deteksiKandidat(p, s.kehadiran, s.tanggal, paper ? 8 : 7)
  const suggested=paper ? acclHistorySuggestion(s,p.kode) : null
  if(suggested && suggested.day<=7 && candidate.pemicu!=="KEMBALI_TANPA_PAPARAN") return {...candidate,pemicu:"PEKERJA_BARU" as const,saranProfil:suggested.profile,keterangan:`Continuing adaptation from ${suggested.previousDate}; suggested day ${suggested.day} based on attendance records. HSE confirms before the plan is applied.`}
  return candidate
}

export function rencanaAktif(s: AppState) {
  return s.rencana.filter((r) => !r.digantikan && r.tanggal === s.tanggal)
}

export function rencanaTanggal(s: AppState) {
  return s.rencana.filter((r) => r.tanggal === s.tanggal)
}

export function recompute(s: AppState): AppState {
  if (!s.rencanaDihitung) return s
  let rencana = [...s.rencana]
  let n = s
  for (const p of s.pekerja) {
    const pn = s.penugasan.find((x) => x.pekerjaKode === p.kode)
    if (!pn) continue
    const tugas = TUGAS.find((t) => t.kode === pn.tugasKode)!
    const paper = currentShift(s)?.calculationVersion === "PDF_V0"
    const hasil = (paper ? calculatePaperPlan(s, p) : null) ?? hitungRencana({
      tanggal: s.tanggal,
      pekerja: p,
      penugasan: pn,
      tugas,
      kandidat: kandidatUntuk(s, p),
      konfirmasi: s.konfirmasi.find((k) => k.pekerjaKode === p.kode),
      bacaan: s.bacaan,
      prakiraan: s.prakiraan,
      aturan: ATURAN_FIXTURE,
    })
    const current = rencana.find((r) => r.pekerjaKode === p.kode && r.tanggal === s.tanggal && !r.digantikan)
    // Once approved, data changes may tighten, never silently relax the accepted schedule.
    const approvedLimit = rencana.filter(row => row.pekerjaKode === p.kode && row.tanggal === s.tanggal && row.disetujuiOleh).toSorted((a,b)=>b.version-a.version)[0]
    if (paper && approvedLimit) {
      hasil.batasHarianMenit = Math.min(hasil.batasHarianMenit, approvedLimit.batasHarianMenit)
      let remaining = hasil.batasHarianMenit
      for (const interval of hasil.intervals) {
        const old = approvedLimit.intervals.find(row => row.jamMulai === interval.jamMulai)
        interval.kerjaDirencanakan = Math.min(interval.kerjaDirencanakan, old?.kerjaDirencanakan ?? 0, remaining)
        remaining -= interval.kerjaDirencanakan
      }
      hasil.totalKerjaMenit = hasil.intervals.reduce((sum,row)=>sum+row.kerjaDirencanakan,0)
    }
    const sig = JSON.stringify([pn.zonaKode, pn.tugasKode, hasil.status, hasil.kualitas, hasil.batasHarianMenit, "personalScore" in hasil ? hasil.personalScore : null, "medicalDataAvailable" in hasil ? hasil.medicalDataAvailable : null, hasil.intervals.map((i) => [i.kualitas, i.isbb, i.kerjaDirencanakan]), "riskColour" in hasil ? hasil.riskColour : null])
    const base = { ...hasil, sig, tanggal: s.tanggal, zonaKode: pn.zonaKode, tugasKode: pn.tugasKode, aturanVersi: paper ? PAPER_RULES.version : ATURAN_FIXTURE.versi, dibuat: now(), pekerjaKode: p.kode }
    if (!current) {
      rencana.push({ ...base, id: `${p.kode}-v1@${s.tanggal}`, version: 1 })
      continue
    }
    if (current.sig === sig) continue
    if (current.disetujuiOleh) {
      const v = current.version + 1
      rencana = rencana.map((r) => (r.id === current.id ? { ...r, digantikan: true } : r))
      rencana.push({ ...base, id: `${p.kode}-v${v}@${s.tanggal}`, version: v })
      n = audit(n, "RENCANA_BERUBAH", `${p.nama}: ${current.id} approved, then inputs changed → v${v} needs re-approval. The old version is kept.`)
    } else {
      rencana = rencana.map((r) => (r.id === current.id ? { ...base, id: current.id, version: current.version } : r))
    }
  }
  return { ...n, rencana }
}

export function deskripsiTindakan(r: Rencana, p: Pekerja): string[] {
  const tugas = TUGAS.find((t) => t.kode === r.tugasKode)!
  const out: string[] = []
  const blok = r.intervals.filter((i) => i.barisNab === null && (i.kualitas === "TERUKUR" || i.kualitas === "REPLAY"))
  if (blok.length > 0)
    out.push(`Stop ${tugas.nama.toLowerCase()} for ${p.nama} in ${namaZona(r.zonaKode)} at ${blok.map((b) => rentangJam(b.jamMulai)).join(", ")}; move the time/zone or switch to an assessed task.`)
  if (r.status === "TINJAU_HSE") out.push(`Do not assign ${p.nama} to heat exposure until the HSE review is complete (see plan reasons ${r.id}).`)
  if (r.status === "ADAPTASI_DIPERLUKAN") out.push(`Apply ${p.nama}'s adaptation schedule: max ${r.batasHarianMenit} min of heat exposure today, follow the hourly allocation.`)
  if (out.length === 0) out.push(`Apply ${p.nama}'s work-rest schedule per plan ${r.id}.`)
  return out
}

export function isiPesan(s: AppState, reguKode: string): { teks: string; rencanaIds: string[] } {
  const regu = REGU.find((r) => r.kode === reguKode)!
  const rs = rencanaAktif(s).filter((r) => r.disetujuiOleh && s.pekerja.find((p) => p.kode === r.pekerjaKode)?.reguKode === reguKode)
  const sumber = [...new Set(rs.map((r) => `${namaZona(r.zonaKode)}: ${r.kualitas.replace(/_/g, " ")}`))].join("; ")
  const baris = rs.map((r) => {
    const p = s.pekerja.find((x) => x.kode === r.pekerjaKode)!
    const schedule = r.intervals.map(interval => `${String(interval.jamMulai).padStart(2,"0")}.00 ${interval.kerjaDirencanakan} min work/${60-interval.kerjaDirencanakan} min rest`).join("; ")
    return `• ${p.nama} · ${r.riskColour ?? r.status.replace(/_/g, " ")}. ${deskripsiTindakan(r, p).join(" ")}${r.riskColour ? `\n  Schedule: ${schedule}.` : ""}`
  })
  const teks = [
    ...(s.demo && s.demo.versi !== "workspace-v3" ? ["SOURCE: HISTORICAL SAMPLE DATA"] : []),
    `TERMA · ${regu.nama}, ${LOKASI}, ${s.tanggal}.`,
    `Source: ${sumber || "Not available yet"}; rules ${[...new Set(rs.map(plan=>ruleLabel(plan.aturanVersi)))].join(", ") || ATURAN_FIXTURE.versi} (parameter v0).`,
    ...baris,
    "Please acknowledge receipt in TERMA, then record the action and its time. Acknowledging the message does not mean the action was carried out.",
    "This message does not state that workers are healthy or medically safe. Complaints or suspected emergencies: follow site SOP, do not wait for the app.",
    `Plan version: ${rs.map((r) => r.id).join(", ")}`,
  ].join("\n")
  return { teks, rencanaIds: rs.map((r) => r.id) }
}

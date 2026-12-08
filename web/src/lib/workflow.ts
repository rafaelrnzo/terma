import { lingkupPekerja } from "./access"
import { JAM_SHIFT, ZONA } from "./config"
import { kualitasBacaan } from "./rules"
import { kandidatUntuk, rencanaAktif } from "./store-plans"
import type { AppState } from "./store-state"
import type { Role, User } from "./types"

export interface WorkflowStep {
  href: string
  no: string
  label: string
  peran: Role[]
  selesai: boolean
  progress: string
}

/** Progress describes the complete current scope, never a single successful record. */
export function workflow(s: AppState, user: User): WorkflowStep[] {
  const pekerja = lingkupPekerja(user, s.pekerja)
  const ids = new Set(pekerja.map((p) => p.kode))
  const penugasan = s.penugasan.filter((p) => ids.has(p.pekerjaKode))
  const lengkap = pekerja.filter((p) => penugasan.some((a) => a.pekerjaKode === p.kode) && p.tanggalMulai <= s.tanggal).length
  const kandidat = pekerja.filter((p) => kandidatUntuk(s, p).pemicu)
  const dikonfirmasi = kandidat.filter((p) => s.konfirmasi.some((k) => k.pekerjaKode === p.kode)).length
  const zona = penugasan.length ? [...new Set(penugasan.map((p) => p.zonaKode))] : ZONA.map((z) => z.kode)
  const kualitas = zona.flatMap((z) => JAM_SHIFT.map((h) => kualitasBacaan(z, s.tanggal, h, s.bacaan, s.prakiraan).kualitas))
  const valid = kualitas.filter((q) => q === "TERUKUR" || q === "REPLAY").length
  const rencana = rencanaAktif(s).filter((r) => ids.has(r.pekerjaKode))
  const disetujui = rencana.filter((r) => r.disetujuiOleh).length
  const semuaDisetujui = pekerja.length > 0 && disetujui === pekerja.length
  const diakui = rencana.filter((r) => s.pengiriman.some((p) => p.status !== "GAGAL" && p.diakui && p.id.split(":")[1]?.split("+").includes(r.id))).length
  const rencanaIds = new Set(rencana.map((r) => r.id))
  const tindakan = s.tindakan.filter((t) => rencanaIds.has(t.rencanaId))
  const verified = tindakan.filter((t) => t.status === "TERVERIFIKASI").length
  const semuaTindakan = semuaDisetujui && rencana.every((r) => tindakan.some((t) => t.rencanaId === r.id))
  return [
    { href: "/impor", no: "1", label: "Company data", peran: ["PETUGAS_DATA", "HSE"], selesai: pekerja.length > 0 && lengkap === pekerja.length, progress: pekerja.length ? `${lengkap}/${pekerja.length} ${pekerja.length === 1 ? "worker" : "workers"} with baseline data` : "No worker data yet" },
    { href: "/paparan", no: "2", label: "Exposure & adaptation", peran: ["HSE"], selesai: pekerja.length > 0 && dikonfirmasi === kandidat.length, progress: kandidat.length ? `${dikonfirmasi}/${kandidat.length} ${kandidat.length === 1 ? "worker" : "workers"} confirmed` : pekerja.length ? "No adaptation candidates" : "Waiting for worker data" },
    { href: "/pengukuran", no: "3", label: "WBGT measurement", peran: ["PETUGAS_DATA", "HSE"], selesai: valid === kualitas.length, progress: `${valid}/${kualitas.length} ${kualitas.length === 1 ? "interval" : "intervals"} with valid readings` },
    { href: "/rencana", no: "4", label: "Plans & approval", peran: ["HSE"], selesai: semuaDisetujui, progress: pekerja.length ? `${disetujui}/${pekerja.length} ${pekerja.length === 1 ? "plan" : "plans"} approved` : "Waiting for worker data" },
    { href: "/instruksi", no: "5", label: "Foreman instructions", peran: ["HSE", "MANDOR"], selesai: semuaDisetujui && diakui === rencana.length, progress: rencana.length ? `${diakui}/${rencana.length} ${rencana.length === 1 ? "plan" : "plans"} acknowledged by foremen` : "Waiting for plans" },
    { href: "/tindakan", no: "6", label: "Actions & verification", peran: ["MANDOR", "HSE"], selesai: semuaTindakan && tindakan.length > 0 && verified === tindakan.length, progress: tindakan.length ? `${verified}/${tindakan.length} ${tindakan.length === 1 ? "action" : "actions"} verified` : "Waiting for actions" },
    { href: "/laporan", no: "7", label: "Report & audit", peran: ["HSE"], selesai: false, progress: "Active date summary" },
  ]
}

export function nextWorkflowStep(s: AppState, user: User) {
  const steps = workflow(s, user)
  if (user.role === "MANDOR") {
    const rs = rencanaAktif(s).filter((r) => s.pekerja.some((p) => p.kode === r.pekerjaKode && p.reguKode === user.reguKode))
    const ids = new Set(rs.map((r) => r.id))
    const perluLapor = s.tindakan.some((t) => ids.has(t.rencanaId) && t.status === "DIAKUI")
    return perluLapor ? steps[5] : steps[4].selesai ? steps[5] : steps[4]
  }
  return steps.find((st) => (user.role === "ADMIN" || st.peran.includes(user.role)) && !st.selesai) ?? steps[2]
}

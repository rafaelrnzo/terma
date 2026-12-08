import { ingestPersonalTelemetry } from "./personal-telemetry"
import { manageBand } from "./band-management"
import { manageClinic } from "./clinic"
import { prepareOperationalData } from "./operational-data"
import { isManagementAction, currentShift, checkpointShift, ensureManagement, isClosedShift, mutableShiftAction, managementOf } from "./management-state"
import { syncCompanyData } from "./company-data"
import { manageWorker } from "./worker-management"
import { shiftActionError } from "./shift-action-validation"
import { ingestIot } from "./iot"
import { manageStationPlacement } from "./station-placement"
import { handleAlert } from "./shift-alerts"
import { saveBaseline, recordReadiness } from "./worker-readiness"
import { manageShift, openShift } from "./shift-management"
import { AksesDitolak, wajib, type Aksi } from "./access"
import { ATURAN_FIXTURE } from "./config"
import { namaZona, rentangJam } from "./rules"
import { bisaMuatDemo, dataDemo, DEMO_VERSION } from "./seed-data"
import { aktor, userById, audit, notice, now, tanggalValid } from "./store-utils"
import { recompute, rencanaAktif, isiPesan, deskripsiTindakan } from "./store-plans"
import { imporPekerja, imporKehadiran, imporPengukuran, imporPrakiraan } from "./store-imports"
import type { ManagementAction } from "./management-types"
import type { WeatherAction } from "./bmkg"
import type { AppState, Action } from "./store-state"
import type { KonfirmasiPaparan, PengukuranWBGT, Tindakan, Pengiriman } from "./types"

const IZIN_AKSI: Partial<Record<Action["type"], Aksi>> = {
  TERIMA_TELEMETRI_PEKERJA: "INPUT_PENGUKURAN",
  ATUR_BAND: "KELOLA_BAND",
  SERAH_BAND: "SERAH_BAND",
  KEMBALI_BAND: "SERAH_BAND",
  AKSES_PROFIL_MEDIS: "KELOLA_KLINIK",
  PERSETUJUAN_MEDIS: "KELOLA_KLINIK",
  SIMPAN_PROFIL_MEDIS: "KELOLA_KLINIK",
  TINDAK_LANJUT_KLINIK: "KELOLA_KLINIK",
  SIMPAN_BASELINE: "KELOLA_BASELINE",
  TINJAU_KONDISI: "TINJAU_KONDISI",
  RESET_ABSEN_MASUK: "RESET_ABSEN",
  RESET_ABSEN_PULANG: "RESET_ABSEN",
  SIAPKAN_OPERASIONAL: "SIAPKAN_OPERASIONAL",
  MUAT_DEMO: "MUAT_DEMO",
  SIMPAN_PEKERJA: "KELOLA_PEKERJA",
  HAPUS_PEKERJA: "KELOLA_PEKERJA",
  ARSIP_PEKERJA: "KELOLA_PEKERJA",
  BUAT_SHIFT: "KELOLA_SHIFT",
  UBAH_SHIFT: "KELOLA_SHIFT",
  HAPUS_SHIFT: "KELOLA_SHIFT",
  TERBITKAN_SHIFT: "KELOLA_SHIFT",
  TUTUP_SHIFT: "KELOLA_SHIFT",
  SET_TANGGAL: "ATUR_TANGGAL",
  IMPOR_PEKERJA: "IMPOR",
  IMPOR_KEHADIRAN: "IMPOR",
  IMPOR_PENGUKURAN: "INPUT_PENGUKURAN",
  IMPOR_PRAKIRAAN: "INPUT_PENGUKURAN",
  INPUT_BACAAN: "INPUT_PENGUKURAN",
  KONFIRMASI: "KONFIRMASI_PAPARAN",
  HITUNG_RENCANA: "HITUNG_RENCANA",
  SETUJUI: "SETUJUI_RENCANA",
  UBAH_PENUGASAN: "UBAH_PENUGASAN",
  BAGIKAN: "KIRIM_INSTRUKSI",
  TANDAI_GAGAL: "KIRIM_INSTRUKSI",
  AKUI: "AKUI_PESAN",
  LAPOR: "LAPOR_TINDAKAN",
  VERIFIKASI: "VERIFIKASI",
}

function reguDari(s: AppState, a: Action): string | undefined {
  if (a.type === "AKUI") return s.pengiriman.find((p) => p.id === a.pengirimanId)?.reguKode
  if (a.type === "LAPOR") return s.tindakan.find((t) => t.id === a.tindakanId)?.reguKode
  return undefined
}

function inner(s: AppState, a: Exclude<Action, ManagementAction | WeatherAction | { type: "SINKRON_PERUSAHAAN" } | { type: "TERIMA_IOT" } | { type: "SIAPKAN_OPERASIONAL" } | { type: "SIMPAN_PENEMPATAN_STATION" } | { type: "HAPUS_PENEMPATAN_STATION" } | { type: "TANGANI_PERINGATAN" }>): AppState {
  switch (a.type) {
    case "TERIMA_TELEMETRI_PEKERJA": return recompute(ingestPersonalTelemetry(s, a.events))
    case "ATUR_BAND":
    case "SERAH_BAND":
    case "KEMBALI_BAND": return manageBand(s, a)
    case "AKSES_PROFIL_MEDIS":
    case "PERSETUJUAN_MEDIS":
    case "SIMPAN_PROFIL_MEDIS":
    case "TINDAK_LANJUT_KLINIK": return manageClinic(s, a)
    case "SIMPAN_BASELINE": return saveBaseline(s, a.input)
    case "CATAT_CHECKIN":
    case "CATAT_PULANG":
    case "RESET_ABSEN_MASUK":
    case "RESET_ABSEN_PULANG":
    case "TINJAU_KONDISI": return recordReadiness(s, a)
    case "MUAT_DEMO":
      if (!bisaMuatDemo(s)) return notice(s, "info", "Seed not run: the workspace already contains data. No data was overwritten.")
      if (!tanggalValid(s.tanggal)) return notice(s, "error", "Invalid plan date.")
      return muatDemo(s)
    case "HYDRATE":
      return a.state
    case "LOGIN": {
      const u = userById(a.userId)
      if (!u) return notice(s, "error", "Unknown account.")
      if (s.sesi?.userId === u.id) return s
      return audit({ ...s, sesi: { userId: u.id, masuk: now() } }, "GANTI_PENGGUNA", `Active user: ${u.nama} (${u.role})`, u.nama)
    }
    case "SET_TANGGAL":
      if (!tanggalValid(a.tanggal)) return notice(s, "error", "Invalid date.")
      return recompute(audit({ ...s, tanggal: a.tanggal }, "TANGGAL_RENCANA", `Plan date changed to ${a.tanggal}`))
    case "IMPOR_PEKERJA":
      return recompute(imporPekerja(s, a.csv, a.source))
    case "IMPOR_KEHADIRAN":
      return recompute(imporKehadiran(s, a.csv, a.source))
    case "IMPOR_PENGUKURAN":
      return recompute(imporPengukuran(s, a.csv, a.source))
    case "IMPOR_PRAKIRAAN":
      return recompute(imporPrakiraan(s, a.csv, a.source))
    case "KONFIRMASI": {
      const p = s.pekerja.find((x) => x.kode === a.pekerjaKode)
      if (!p) return notice(s, "error", "Worker not found.")
      const k: KonfirmasiPaparan = { pekerjaKode: a.pekerjaKode, profil: a.profil, hariAdaptasi: a.hari, dikonfirmasiOleh: aktor(s)!.nama, waktu: now() }
      const n = audit({ ...s, konfirmasi: [...s.konfirmasi.filter((x) => x.pekerjaKode !== a.pekerjaKode), k] }, "KONFIRMASI_PAPARAN", `${p.nama}: profile ${a.profil}, day ${a.hari}`)
      return recompute(notice(n, "ok", `Exposure history for ${p.nama} confirmed.`))
    }
    case "INPUT_BACAAN": {
      const u = aktor(s)!
      const r: PengukuranWBGT = { zonaKode: a.zonaKode, tanggal: s.tanggal, jamMulai: a.jamMulai, isbb: a.isbb, idAlat: a.idAlat, pencatat: u.nama, kalibrasi: a.kalibrasi || "Not available", origin: "MANUAL", waktuCatat: now() }
      const bacaan = [...s.bacaan.filter((b) => !(b.zonaKode === a.zonaKode && b.tanggal === s.tanggal && b.jamMulai === a.jamMulai)), r]
      const n = audit({ ...s, bacaan }, "PENGUKURAN", `Manual input ${namaZona(a.zonaKode)} ${s.tanggal} ${rentangJam(a.jamMulai)}: WBGT ${a.isbb}°C (${a.idAlat})`)
      return recompute(notice(n, "ok", "WBGT reading recorded."))
    }
    case "HITUNG_RENCANA": {
      const n = recompute({ ...s, rencanaDihitung: true })
      return notice(audit(n, "HITUNG_RENCANA", `${rencanaAktif(n).length} plans for ${s.tanggal} calculated with ${ATURAN_FIXTURE.versi}`), "ok", "Plans calculated.")
    }
    case "SETUJUI": {
      const r = s.rencana.find((x) => x.id === a.rencanaId)
      if (!r || r.digantikan) return notice(s, "error", "Plan not found or already replaced by a newer version.")
      if (r.disetujuiOleh) return notice(s, "info", "Plan already approved.")
      const p = s.pekerja.find((x) => x.kode === r.pekerjaKode)!
      const rencana = s.rencana.map((x) => (x.id === r.id ? { ...x, disetujuiOleh: aktor(s)!.nama, waktuPersetujuan: now() } : x))
      const sudah = new Set(s.tindakan.map((t) => t.id))
      const baru: Tindakan[] = deskripsiTindakan(r, p)
        .map((d, i) => ({ id: `${r.id}-T${i + 1}`, rencanaId: r.id, reguKode: p.reguKode, pekerjaKode: p.kode, deskripsi: d, status: "DIBUAT" as const, menitDirencanakan: r.totalKerjaMenit }))
        .filter((t) => !sudah.has(t.id))
      const n = audit({ ...s, rencana, tindakan: [...s.tindakan, ...baru] }, "SETUJUI_RENCANA", `${r.id} (${p.nama}, ${r.status}) approved; ${baru.length} ${baru.length === 1 ? "action" : "actions"} created`)
      return notice(n, "ok", `Plan ${r.id} (${p.nama}) approved.`)
    }
    case "UBAH_PENUGASAN": {
      const p = s.pekerja.find((x) => x.kode === a.pekerjaKode)!
      const penugasan = s.penugasan.map((x) => (x.pekerjaKode === a.pekerjaKode ? { ...x, zonaKode: a.zonaKode, tugasKode: a.tugasKode, version: x.version + 1 } : x))
      const n = audit({ ...s, penugasan }, "UBAH_PENUGASAN", `${p.nama} → ${namaZona(a.zonaKode)}, task ${a.tugasKode}`)
      return recompute(notice(n, "ok", `Assignment for ${p.nama} changed. Plan recalculated.`))
    }
    case "BAGIKAN": {
      const { teks, rencanaIds } = isiPesan(s, a.reguKode)
      if (rencanaIds.length === 0) return notice(s, "error", "No approved plans for this crew yet.")
      const id = `${a.reguKode}:${rencanaIds.join("+")}`
      const ada = s.pengiriman.find((p) => p.id === id)
      if (ada && ada.status === "DIBAGIKAN_MANUAL") return notice(s, "info", "This message version is already recorded as shared. Not duplicated.")
      const kirim: Pengiriman = { id, reguKode: a.reguKode, kanal: a.kanal, isi: teks, status: "DIBAGIKAN_MANUAL", waktu: now(), buktiKanal: undefined, diakui: false }
      const pengiriman = [kirim, ...s.pengiriman.filter((p) => p.id !== id)]
      const tindakan = s.tindakan.map((t) => (rencanaIds.includes(t.rencanaId) && t.status === "DIBUAT" ? { ...t, status: "DISAMPAIKAN" as const } : t))
      const n = audit({ ...s, pengiriman, tindakan }, "BAGIKAN_INSTRUKSI", `${a.reguKode}: shared manually via ${a.kanal} (no automatic channel proof)`)
      return notice(n, "ok", "Instructions recorded as shared. Awaiting foreman acknowledgement in TERMA.")
    }
    case "TANDAI_GAGAL": {
      const k = s.pengiriman.find((p) => p.id === a.pengirimanId)
      if (!k) return notice(s, "error", "Delivery not found.")
      if (k.diakui) return notice(s, "error", "Message already acknowledged by the foreman.")
      const ids = k.id.split(":")[1].split("+")
      const pengiriman = s.pengiriman.map((p) => (p.id === k.id ? { ...p, status: "GAGAL" as const, buktiKanal: a.alasan } : p))
      const tindakan = s.tindakan.map((t) => (ids.includes(t.rencanaId) && t.status === "DISAMPAIKAN" ? { ...t, status: "DIBUAT" as const } : t))
      return notice(audit({ ...s, pengiriman, tindakan }, "GAGAL_DIBAGIKAN", `${k.reguKode}: ${a.alasan}`), "error", "Marked as failed. Actions reverted to not yet delivered.")
    }
    case "AKUI": {
      const k = s.pengiriman.find((p) => p.id === a.pengirimanId)
      if (!k) return notice(s, "error", "Delivery not found.")
      if (k.status === "GAGAL") return notice(s, "error", "A message that failed to share cannot be acknowledged.")
      if (k.diakui) return notice(s, "info", "Receipt already acknowledged.")
      const ids = k.id.split(":")[1].split("+")
      const pengiriman = s.pengiriman.map((p) => (p.id === k.id ? { ...p, diakui: true } : p))
      const tindakan = s.tindakan.map((t) => (ids.includes(t.rencanaId) && t.status === "DISAMPAIKAN" ? { ...t, status: "DIAKUI" as const } : t))
      return notice(audit({ ...s, pengiriman, tindakan }, "AKUI_PESAN", `${k.reguKode}: message acknowledged (does not mean actions were carried out)`), "ok", "Receipt acknowledged. Record the actions.")
    }
    case "LAPOR": {
      const t = s.tindakan.find((x) => x.id === a.tindakanId)
      if (!t) return notice(s, "error", "Action not found.")
      if (!["DIAKUI", "TINDAKAN_DILAPORKAN", "BELUM_SELESAI"].includes(t.status)) return notice(s, "error", "Action has not been acknowledged from the message.")
      if (!a.dijalankan && !a.alasan?.trim()) return notice(s, "error", "A reason is required when the action was not carried out.")
      const tindakan = s.tindakan.map((x) =>
        x.id === t.id ? { ...x, status: "TINDAKAN_DILAPORKAN" as const, dijalankan: a.dijalankan, pelaksana: a.pelaksana, waktuTindakan: a.waktu, menitDilaporkan: a.menit, alasanTidakDijalankan: a.alasan, pemeriksa: undefined, waktuVerifikasi: undefined, menitDiverifikasi: undefined } : x,
      )
      const n = audit({ ...s, tindakan }, "LAPOR_TINDAKAN", `${t.id}: ${a.dijalankan ? "carried out" : "not carried out · " + a.alasan} (${a.menit} min of exposure reported)`)
      return notice(n, "ok", t.status === "TINDAKAN_DILAPORKAN" ? "Report updated (not duplicated)." : "Action reported. Awaiting HSE verification.")
    }
    case "VERIFIKASI": {
      const t = s.tindakan.find((x) => x.id === a.tindakanId)
      if (!t) return notice(s, "error", "Action not found.")
      if (t.status !== "TINDAKAN_DILAPORKAN") return notice(s, "error", "Only reported actions can be verified.")
      const tindakan = s.tindakan.map((x) => (x.id === t.id ? { ...x, status: a.hasil, pemeriksa: aktor(s)!.nama, waktuVerifikasi: now(), menitDiverifikasi: a.menit } : x))
      return notice(audit({ ...s, tindakan }, "VERIFIKASI", `${t.id}: ${a.hasil}`), "ok", a.hasil === "TERVERIFIKASI" ? "Action verified." : "Marked as not completed.")
    }
  }
}

export function reducer(s: AppState, a: Action): AppState {
  if (a.type === "SINKRON_PERUSAHAAN") return syncCompanyData(s)
  // Devices authenticate at /api/iot, independent of the role signed in on this browser.
  if (a.type === "TERIMA_IOT") return ingestIot(s, a.events)
  if (a.type === "SIMPAN_PENEMPATAN_STATION" || a.type === "HAPUS_PENEMPATAN_STATION") return manageStationPlacement(s, a)
  if (a.type === "TANGANI_PERINGATAN") return handleAlert(s, a)
  if (a.type === "CUACA_MULAI") return { ...s, weather: { ...s.weather, status: "loading", error: undefined } }
  if (a.type === "CUACA_GAGAL") return { ...s, weather: { ...s.weather, status: "error", error: a.pesan } }
  if (a.type === "CUACA_DITERIMA") {
    const next = { ...s, weather: { status: "ready" as const, data: a.data } }
    const shift = currentShift(s)
    if (shift?.status !== "DRAFT" || s.rencana.some(plan => plan.disetujuiOleh)) return next
    const records = new Map(s.prakiraan.map(record => [`${record.tanggal}:${record.jamMulai}`, record]))
    for (const record of a.data.records) records.set(`${record.tanggal}:${record.jamMulai}`, record)
    return checkpointShift(recompute({ ...next, prakiraan: [...records.values()] }))
  }
  const aksi = IZIN_AKSI[a.type]
  if (aksi) {
    const u = aktor(s)
    if (!u) return notice(s, "error", "Select a user first.")
    try {
      wajib(u, aksi, reguDari(s, a))
    } catch (e) {
      if (e instanceof AksesDitolak) return notice(audit(s, "AKSES_DITOLAK", `${a.type}: ${e.message}`), "error", `Access denied: ${e.message}`)
      throw e
    }
  }
  if (a.type === "AKSES_PROFIL_MEDIS" || a.type === "PERSETUJUAN_MEDIS" || a.type === "SIMPAN_PROFIL_MEDIS" || a.type === "TINDAK_LANJUT_KLINIK") return checkpointShift(manageClinic(s, a))
  if (a.type === "SIMPAN_BASELINE") return saveBaseline(s, a.input)
  if (a.type === "SIAPKAN_OPERASIONAL") return prepareOperationalData(s, reducer)

  if (isManagementAction(a)) {
    if (a.type === "SIMPAN_PEKERJA" || a.type === "HAPUS_PEKERJA" || a.type === "ARSIP_PEKERJA") return manageWorker(s, a)
    return manageShift(s, a)
  }
  if (s.management && a.type === "SET_TANGGAL") return openShift(s, a.tanggal)
  if (s.management && a.type === "IMPOR_PEKERJA") {
    const management = managementOf(s)
    const imported = imporPekerja({ ...s, pekerja: management.workers, penugasan: management.assignments }, a.csv, a.source)
    return { ...imported, pekerja: s.pekerja, penugasan: s.penugasan, management: { ...management, workers: imported.pekerja, assignments: imported.penugasan } }
  }
  if (isClosedShift(s) && mutableShiftAction(a)) return notice(s, "error", "The shift is closed and read-only. Create a new shift for the next work.")
  if (currentShift(s)?.status === "DRAFT" && (a.type === "BAGIKAN" || a.type === "AKUI" || a.type === "LAPOR" || a.type === "VERIFIKASI")) return notice(s, "error", "Publish the shift after the plans are approved, then continue with execution.")
  if (s.management && mutableShiftAction(a) && a.type !== "MUAT_DEMO" && !currentShift(s)) return notice(s, "error", "Create or open a shift before recording operational data.")
  const invalid = shiftActionError(s, a)
  if (invalid) return notice(s, "error", invalid)
  const next = inner(s, a)
  return a.type === "MUAT_DEMO" && s.management ? ensureManagement(next) : checkpointShift(next)
}

/** Run synthetic inputs through the same validation, rule engine, and lifecycle as user actions. */
function muatDemo(awal: AppState): AppState {
  const csv = dataDemo(awal.tanggal)
  let s: AppState = { ...awal, demo: { versi: DEMO_VERSION, tanggal: awal.tanggal } }
  delete s.management
  const run = (action: Action) => { s = reducer(s, action) }
  run({ type: "IMPOR_PEKERJA", csv: csv.pekerja, source: "demo-pekerja.csv (synthetic)" })
  s = { ...s, pekerja: s.pekerja.map((p) => ({ ...p, origin: "SINTETIS" })) }
  run({ type: "IMPOR_KEHADIRAN", csv: csv.kehadiran, source: "demo-kehadiran.csv (synthetic)" })
  run({ type: "IMPOR_PENGUKURAN", csv: csv.pengukuran, source: "demo-wbgt.csv (synthetic replay)" })
  run({ type: "IMPOR_PRAKIRAAN", csv: csv.prakiraan, source: "demo-prakiraan.csv (not actual BMKG)" })
  run({ type: "KONFIRMASI", pekerjaKode: "DEMO001", profil: "PEKERJA_BARU", hari: 1 })
  run({ type: "KONFIRMASI", pekerjaKode: "DEMO003", profil: "BERPENGALAMAN_KEMBALI", hari: 1 })
  run({ type: "HITUNG_RENCANA" })
  for (const kode of ["DEMO001", "DEMO003", "DEMO006", "DEMO007", "DEMO008"]) {
    run({ type: "SETUJUI", rencanaId: `${kode}-v1@${s.tanggal}` })
  }
  run({ type: "BAGIKAN", reguKode: "COR", kanal: "local simulation (no message sent)" })
  run({ type: "BAGIKAN", reguKode: "BEK", kanal: "local simulation (no message sent)" })
  run({ type: "LOGIN", userId: "mandor-budi" })
  run({ type: "AKUI", pengirimanId: s.pengiriman.find((p) => p.reguKode === "COR")!.id })
  const id = (kode: string) => s.tindakan.find((t) => t.pekerjaKode === kode)!.id
  run({ type: "LAPOR", tindakanId: id("DEMO001"), dijalankan: true, pelaksana: "Budi (simulated)", waktu: "09:30", menit: 80 })
  run({ type: "LAPOR", tindakanId: id("DEMO003"), dijalankan: true, pelaksana: "Budi (simulated)", waktu: "12:00", menit: 220 })
  run({ type: "LOGIN", userId: awal.sesi!.userId })
  run({ type: "VERIFIKASI", tindakanId: id("DEMO001"), hasil: "TERVERIFIKASI", menit: 75 })
  // Preserve the original session and explicitly label simulated decisions on detail pages.
  s = {
    ...s,
    sesi: awal.sesi,
    konfirmasi: s.konfirmasi.map((k) => ({ ...k, dikonfirmasiOleh: `${k.dikonfirmasiOleh} (simulated)` })),
    rencana: s.rencana.map((r) => r.disetujuiOleh ? { ...r, disetujuiOleh: `${r.disetujuiOleh} (simulated)` } : r),
    tindakan: s.tindakan.map((t) => t.pemeriksa ? { ...t, pemeriksa: `${t.pemeriksa} (simulated)` } : t),
  }
  return notice(audit(s, "MUAT_DEMO", `${DEMO_VERSION}: 8 workers and a sample flow for ${s.tanggal}. No external delivery.`), "ok", "Demo data loaded. All data and activity are simulated, not operational records.")
}

// Site configuration: master data for one location (PRD P0 = one site, one assignment flow).
// In a deployment this comes from the backend's site config; the frontend reads it from here
// until the API exists.

import type { Aturan, Regu, Tugas, User, Zona } from "./types"

export const LOKASI = "Building Project · Site 1"
export const NORMAL_PAPARAN_MENIT = 480 // planned normal exposure: 8 hours
export const JAM_SHIFT = [8, 9, 10, 11, 12, 13, 14, 15] // hourly intervals 08.00–16.00
/**
 * Maximum age of a WBGT reading relative to the start of the interval it covers. Set by HSE in
 * the site configuration (PRD F-ENV-03); a reading taken earlier than this is KEDALUWARSA.
 */
export const AMBANG_USIA_BACAAN_MENIT = 120

/** People at this site. The active user is picked in the header; roles limit what each can change. */
/** Used by any account without a password set via scripts/set-password.mjs; shown on the login screen. */
export const DEMO_PASSWORD = "terma-demo"
export const SYSTEM_USER_ID = "sistem-terma"
export const USERS: User[] = [
  { id: "hse-ratna", username: "ratna", nama: "Ratna", role: "HSE" },
  { id: "mandor-budi", username: "budi", nama: "Budi", role: "MANDOR", reguKode: "COR" },
  { id: "mandor-sari", username: "sari", nama: "Sari", role: "MANDOR", reguKode: "BEK" },
  { id: "data-tono", username: "tono", nama: "Tono", role: "PETUGAS_DATA" },
  { id: "klinik-dewi", username: "dewi", nama: "Dewi", role: "KLINIK" },
  { id: "admin-demo", username: "admin", nama: "Admin", role: "ADMIN" },
  { id: "pegawai-demo-raya", username: "raya", nama: "Raya", role: "PEGAWAI", pekerjaKode: "RAYA001" },
  // Server jobs (05.30 draft) act as this account; it can never sign in (see lib/server/auth.ts).
  { id: SYSTEM_USER_ID, username: "sistem", nama: "TERMA System (automatic)", role: "HSE" },
]

export const BAND_UNITS: string[] = ["BAND-01", "BAND-02"]

export const REGU: Regu[] = [
  { kode: "COR", nama: "Concrete Crew", mandorId: "mandor-budi" },
  { kode: "BEK", nama: "Formwork Crew", mandorId: "mandor-sari" },
]

export const ZONA: Zona[] = [
  { kode: "COR_B", nama: "Zone Cor B (open)" },
  { kode: "BEK_A", nama: "Zone Bekisting A (open)" },
  { kode: "GUDANG", nama: "Zone Gudang (shaded)" },
]

export const TUGAS: Tugas[] = [
  { kode: "PENGECORAN", nama: "Concrete pouring", beban: "BERAT" },
  { kode: "PEMBESIAN", nama: "Rebar work", beban: "SEDANG" },
  { kode: "BEKISTING", nama: "Formwork installation", beban: "SEDANG" },
  { kode: "PENGELASAN", nama: "Welding", beban: "SEDANG" },
  { kode: "ANGKUT", nama: "Light material hauling", beban: "SEDANG" },
  { kode: "PEMERIKSAAN", nama: "Equipment inspection (shaded)", beban: "RINGAN" },
]

/**
 * NAB table transcribed from the first PRD, citing Permenaker 5/2018. Not yet verified against the
 * official text, so it stays labelled as a fixture rule (PRD F-RULE-01) until HSE approves it.
 * A missing key means the combination is unsupported, never zero.
 */
export const ATURAN_FIXTURE: Aturan = {
  kode: "NAB-FIXTURE",
  versi: "v0-fixture",
  sumber: "Initial PRD table, based on Permenaker 5/2018 (not yet verified against the official text)",
  isFixture: true,
  apdDidukung: ["Standard"],
  rows: [
    { label: "75–100%", kerjaMaksMenit: 60, nab: { RINGAN: 31.0, SEDANG: 28.0 } },
    { label: "50–75%", kerjaMaksMenit: 45, nab: { RINGAN: 31.0, SEDANG: 29.0, BERAT: 27.5 } },
    { label: "25–50%", kerjaMaksMenit: 30, nab: { RINGAN: 32.0, SEDANG: 30.0, BERAT: 29.0, SANGAT_BERAT: 28.0 } },
    { label: "0–25%", kerjaMaksMenit: 15, nab: { RINGAN: 32.5, SEDANG: 31.5, BERAT: 30.5, SANGAT_BERAT: 30.0 } },
  ],
}

/** Today's operational date in Jakarta, independent of the server's timezone. */
export function hariIni(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
}

/** Start of a Jakarta operational interval as epoch milliseconds. */
export function awalInterval(tanggal: string, jam: number): number {
  return Date.parse(`${tanggal}T00:00:00+07:00`) + jam * 3600000
}

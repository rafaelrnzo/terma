import type { Tindakan } from "./types"

export const FILTER_TINDAKAN = [
  { value: "SEMUA", label: "All statuses" },
  { value: "MENUNGGU", label: "Awaiting report" },
  { value: "VERIFIKASI", label: "Needs verification" },
  { value: "TERVERIFIKASI", label: "Verified" },
  { value: "BELUM_SELESAI", label: "Not completed" },
  { value: "DIBATALKAN", label: "Cancelled" },
] as const

/** Presentation grouping only; never changes the recorded lifecycle. */
export function kelompokTindakan(t: Tindakan, dibatalkan: boolean) {
  if (dibatalkan) return "DIBATALKAN"
  if (t.status === "TINDAKAN_DILAPORKAN") return "VERIFIKASI"
  if (t.status === "TERVERIFIKASI" || t.status === "BELUM_SELESAI") return t.status
  return "MENUNGGU"
}

export function cocokPencarianTindakan(t: Tindakan, nama: string, query: string) {
  const text = `${nama} ${t.id} ${t.pekerjaKode} ${t.reguKode} ${t.deskripsi}`.toLocaleLowerCase("en-GB")
  return query.trim().toLocaleLowerCase("en-GB").split(/\s+/).every((term) => text.includes(term))
}

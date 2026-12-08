import type { Role, User } from "./types"

export const NAV_GROUPS = [
  { label: "Home & shifts", href: "/ringkasan", routes: [{ href: "/ringkasan", label: "Home & shifts" }] },
  { label: "Shift assistant", href: "/asisten", routes: [{ href: "/asisten", label: "Shift assistant" }] },
  { label: "Worker data", href: "/impor", routes: [{ href: "/impor", label: "Worker data" }] },
  { label: "Shift operations", href: "/rencana", routes: [{ href: "/rencana", label: "Shift planning" }, { href: "/instruksi", label: "Crew instructions" }, { href: "/tindakan", label: "Execution & verification" }] },
  { label: "Forecasting", href: "/forecasting", routes: [{ href: "/forecasting", label: "Forecast map" }] },
  { label: "Monitoring", href: "/monitoring", routes: [{ href: "/monitoring", label: "Monitor shift" }, { href: "/pengukuran", label: "WBGT readings", hiddenInNav: true }, { href: "/perangkat", label: "IoT devices" }] },
  { label: "Reports", href: "/laporan", routes: [{ href: "/laporan", label: "Report centre" }, { href: "/laporan/bulanan", label: "Monthly summary", hiddenInNav: true }] },
  { label: "Clinic", href: "/klinik", routes: [{ href: "/klinik", label: "Clinic inbox" }] },
]

export const ROLE_WORKSPACE: Record<Role, { title: string; purpose: string; nav: string; href: string }> = {
  ADMIN: { title: "Admin dashboard", purpose: "Monitor all sites, manage operations, and access clinic data.", nav: "Admin dashboard", href: "/pengelola" },
  KLINIK: { title: "Clinic workspace", purpose: "Follow up on check-ins and manage worker consents and examination summaries.", nav: "Clinic inbox", href: "/klinik" },
  HSE: { title: "HSE workspace", purpose: "Prepare shifts, approve plans, then verify foreman reports until the shift ends.", nav: "Home & shifts", href: "/hse" },
  MANDOR: { title: "Your crew tasks", purpose: "Receive HSE instructions, monitor your crew, and report work carried out.", nav: "Crew tasks", href: "/mandor" },
  PETUGAS_DATA: { title: "Data preparation", purpose: "Complete worker data, WBGT readings, and forecasts so HSE can prepare the plan.", nav: "Data preparation", href: "/admin" },
  PEGAWAI: { title: "My attendance", purpose: "Record your attendance and body condition for your assigned shift.", nav: "My attendance", href: "/pegawai" },
}

export function roleHomePath(user: User) { return ROLE_WORKSPACE[user.role].href }

export function navigationFor(user: User | null) {
  if (user?.role === "PEGAWAI") return [NAV_GROUPS[0]]
  if (user?.role === "KLINIK") return NAV_GROUPS.filter(group => ["/ringkasan", "/impor", "/laporan"].includes(group.href))
  return NAV_GROUPS.filter(group => (!user || group.routes.some(route=>pageAllowedFor(user,route.href))) && (user?.role !== "MANDOR" || group.href !== "/impor"))
}

export const SHIFT_ROUTES = ["/paparan", "/pengukuran", "/rencana", "/instruksi", "/tindakan"]
export function isShiftRoute(path: string) {
  return SHIFT_ROUTES.includes(path) || path.startsWith("/pekerja/") || path.startsWith("/regu/")
}
export function navigationGroup(path: string) {
  if (path === "/paparan") return NAV_GROUPS.find(group=>group.href==="/rencana")
  if (path === "/absensi") return NAV_GROUPS.find(group=>group.href==="/monitoring")
  if (path === "/analitik") return NAV_GROUPS.find(group=>group.href==="/monitoring")
  if (path === "/kesehatan-awal") return NAV_GROUPS.find(group=>group.href==="/impor")
  if (path === "/kesehatan") return NAV_GROUPS.find(group=>group.href==="/laporan")
  if (path.startsWith("/pemantauan/")) return NAV_GROUPS.find(group=>group.href==="/impor")
  if (path.startsWith("/shift/") || Object.values(ROLE_WORKSPACE).some(workspace => workspace.href === path)) return NAV_GROUPS[0]
  if (path.startsWith("/pekerja/") || path.startsWith("/regu/")) return NAV_GROUPS.find(group=>group.href==="/rencana")
  return NAV_GROUPS.find(group => group.routes.some(route => route.href === path))
}

/** Browser prototype route projection; server authentication remains a separate integration. */
export function pageAllowedFor(user: User, path: string) {
  if (user.role === "ADMIN") return true
  if (user.role === "PEGAWAI") return ["/", "/ringkasan", "/pegawai", "/kiosk"].includes(path)
  if (path === "/asisten") return user.role === "HSE"
  if (path === "/pengelola" || path === "/pegawai") return false
  if (path === "/laporan/bulanan") return ["HSE","MANDOR","KLINIK"].includes(user.role)
  if (path.startsWith("/pemantauan/")) return user.role === "HSE" || user.role === "KLINIK"
  if (path.startsWith("/klinik")) return user.role === "KLINIK"
  const home = Object.entries(ROLE_WORKSPACE).find(([,value])=>value.href===path)
  if (home) return home[0] === user.role
  if (["/", "/kiosk", "/ringkasan"].includes(path)) return true
  if (user.role === "PETUGAS_DATA") return ["/impor","/absensi","/kesehatan-awal","/forecasting","/pengukuran","/perangkat","/monitoring"].includes(path) || path.startsWith("/shift/")
  if (user.role === "KLINIK") return ["/impor","/kesehatan-awal","/kesehatan","/monitoring"].includes(path)
  if (user.role === "MANDOR") return !["/impor","/kesehatan-awal","/paparan","/rencana","/pengukuran"].includes(path)
  return true
}

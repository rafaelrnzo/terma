"use client"

import { useState, type CSSProperties, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Wordmark } from "@/components/wordmark"
import { DEVICE_ART } from "@/components/figures/terma/generated-art"
import { DEVICE_ANCHORS } from "@/components/figures/terma/generated-view"
import { LABEL_PERAN } from "@/lib/access"
import { DEMO_PASSWORD, SYSTEM_USER_ID, USERS } from "@/lib/config"
import { useApp } from "@/lib/store"

// Callout label position for each device anchor on the 900×540 drawing.
const CALLOUTS = [
  { key: "station", label: "Station", note: "WBGT sensor", at: [190, 110] },
  { key: "water", label: "Water Station", note: "RFID drink log", at: [270, 440] },
  { key: "band", label: "Band", note: "Heart rate · skin", at: [600, 440] },
  { key: "gateway", label: "Gateway", note: "Site server", at: [745, 250] },
] as const

/** Sign-in for every operational screen, the kiosk tablet included. */
export function LoginScreen() {
  const { signedIn } = useApp()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) }).catch(() => null)
    setBusy(false)
    if (response?.ok) { setPassword(""); signedIn(); return }
    // SAFETY: /api/auth/login answers errors as { error: string }.
    const body = response ? await response.json().catch(() => null) as { error?: string } | null : null
    setError(body?.error ?? "Unable to reach the TERMA server.")
  }
  return <main className="grid min-h-dvh bg-primary p-3 sm:p-6 lg:p-10">
    <div className="grid overflow-hidden rounded-2xl bg-card shadow-2xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form onSubmit={submit} className="flex flex-col gap-8 px-6 py-8 sm:px-12 lg:px-16 lg:py-12" aria-labelledby="login-title">
        <Wordmark href="/" />
        <div className="my-auto w-full max-w-md space-y-7">
          <div>
            <h1 id="login-title" className="font-heading text-4xl font-bold tracking-tight">SIGN IN</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Welcome to TERMA, heat-stress monitoring for construction sites. Pick a role to fill in a demo account.</p>
          </div>
          <fieldset className="space-y-2.5">
            <legend className="mb-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">Quick sign-in</legend>
            <div className="flex flex-wrap gap-2">{USERS.filter(user => user.id !== SYSTEM_USER_ID).map(user => <button key={user.id} type="button" aria-pressed={username === user.username} title={user.nama} className="rounded-full border px-3 py-1.5 text-left text-xs transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground" onClick={() => { setUsername(user.username); setPassword(DEMO_PASSWORD); setError("") }}><span className="font-medium">{LABEL_PERAN[user.role]}</span> <span className="opacity-70">· {user.nama}</span></button>)}</div>
          </fieldset>
          <div className="space-y-2"><Label htmlFor="login-user">Username</Label><Input id="login-user" className="h-11" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required autoFocus /></div>
          <div className="space-y-2"><Label htmlFor="login-password">Password</Label><Input id="login-password" className="h-11" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="h-11 w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Button>
        </div>
        <p className="text-sm text-muted-foreground">Need an account? Ask your HSE admin.</p>
      </form>
      <figure className="login-art iso relative hidden flex-col justify-center bg-primary/5 p-10 lg:flex" aria-labelledby="login-art-caption">
        <svg className="iso-svg" viewBox="110 40 720 470" role="img" aria-label="TERMA devices: Station, Water Station, Band, and Gateway">
          <g className="login-art-float">
            {/* SAFETY: geometry is generated locally from the Anatomy kit; no user content enters the SVG markup. */}
            <g dangerouslySetInnerHTML={{ __html: DEVICE_ART }} />
            <g aria-hidden="true">{CALLOUTS.filter(({ key }) => key !== "gateway").map(({ key }, i) => { const [ax, ay] = DEVICE_ANCHORS[key], [gx, gy] = DEVICE_ANCHORS.gateway; return <circle key={key} className="login-packet" cx={ax} cy={ay} r="3.5" fill="var(--primary)" style={{ "--dx": `${gx - ax}px`, "--dy": `${gy - ay}px`, animationDelay: `${1.6 + i * 0.9}s` } as CSSProperties} /> })}</g>
            <g aria-hidden="true">{CALLOUTS.map(({ key, label, note, at: [x, y] }, i) => { const [ax, ay] = DEVICE_ANCHORS[key]; return <g key={key} className="login-callout" style={{ animationDelay: `${0.3 + i * 0.15}s` }}>
              <line x1={ax} y1={ay} x2={x} y2={y} stroke="var(--primary)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={ax} cy={ay} r="4" fill="var(--primary)" /><circle className="login-ring" cx={ax} cy={ay} r="9" fill="none" stroke="var(--primary)" style={{ animationDelay: `${i * 0.5}s` }} />
              <text x={x} y={y < ay ? y - 24 : y + 18} textAnchor="middle" className="fill-foreground text-[14px] font-semibold">{label}</text>
              <text x={x} y={y < ay ? y - 9 : y + 33} textAnchor="middle" className="fill-muted-foreground text-[11px]">{note}</text>
            </g> })}</g>
          </g>
        </svg>
        <figcaption id="login-art-caption" className="absolute inset-x-10 bottom-8 text-sm text-muted-foreground"><span className="font-medium text-foreground">Every reading, connected.</span> Station, Water Station and Band report to the site gateway in real time.</figcaption>
      </figure>
    </div>
  </main>
}

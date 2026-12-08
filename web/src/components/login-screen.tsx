"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Wordmark } from "@/components/wordmark"
import { LABEL_PERAN } from "@/lib/access"
import { DEMO_PASSWORD, SYSTEM_USER_ID, USERS } from "@/lib/config"
import { useApp } from "@/lib/store"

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
  return <main className="grid min-h-dvh place-items-center bg-background p-6">
    <form onSubmit={submit} className="summon-panel w-full max-w-sm space-y-5 p-6" aria-labelledby="login-title">
      <Wordmark />
      <div><h1 id="login-title" className="font-heading text-xl font-semibold">Sign in to TERMA</h1><p className="mt-1 text-sm text-muted-foreground">Pick a role below to fill in a demo account, then sign in.</p></div>
      <fieldset className="space-y-2"><legend className="text-sm font-medium">Quick sign-in</legend><div className="grid grid-cols-2 gap-2">{USERS.filter(user => user.id !== SYSTEM_USER_ID).map(user => <Button key={user.id} type="button" variant={username === user.username ? "default" : "outline"} className="h-auto flex-col items-start gap-0 py-2 text-left" onClick={() => { setUsername(user.username); setPassword(DEMO_PASSWORD); setError("") }}><span>{LABEL_PERAN[user.role]}</span><span className="text-xs font-normal opacity-70">{user.nama}</span></Button>)}</div></fieldset>
      <div className="space-y-2"><Label htmlFor="login-user">Username</Label><Input id="login-user" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required autoFocus /></div>
      <div className="space-y-2"><Label htmlFor="login-password">Password</Label><Input id="login-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Button>
    </form>
  </main>
}

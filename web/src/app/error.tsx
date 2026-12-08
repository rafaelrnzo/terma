"use client"
import { Button } from "@/components/ui/button"
export default function PageError({ reset }: { reset: () => void }) {
  return <section className="summon-panel space-y-4 p-6" role="alert"><h1 className="text-xl font-semibold">This page could not be opened</h1><p className="text-sm text-muted-foreground">Try reloading the page.</p><Button onClick={reset}>Try again</Button></section>
}

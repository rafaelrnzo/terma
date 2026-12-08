"use client"

import { useEffect, useRef, useState } from "react"
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/csr/Pause"
import { PlayIcon as Play } from "@phosphor-icons/react/dist/csr/Play"
import { ArrowCounterClockwiseIcon as RotateCcw } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise"
import { Button } from "@/components/ui/button"

const steps = [
  { title: "HSE prepares the plan", description: "Review heat data and each worker's needs.", document: "Work-rest plan", detail: "Exposure limits and schedule are checked before approval.", owner: "HSE officer", output: "Plan reviewed" },
  { title: "Foreman carries it out", description: "Receive instructions, then record actual work duration.", document: "Execution record", detail: "The foreman records actions and actual duration for the crew.", owner: "Crew foreman", output: "Execution recorded" },
  { title: "HSE verifies", description: "Check the report before closing the action.", document: "Shift verification result", detail: "HSE checks the report and the result goes into the shift summary.", owner: "HSE officer", output: "Report checked" },
]

export function LandingHandoff() {
  const root = useRef<HTMLElement>(null)
  const autoStarted = useRef(false)
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [reduced, setReduced] = useState(true)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncPreference = () => {
      setReduced(preference.matches)
      if (preference.matches) setPlaying(false)
    }
    syncPreference()
    setReady(true)
    preference.addEventListener("change", syncPreference)
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying(false)
      else if (!autoStarted.current && !preference.matches && !document.hidden) {
        autoStarted.current = true
        setPlaying(true)
      }
    }, { threshold: 0.35 })
    if (root.current) observer.observe(root.current)
    const onVisibility = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      observer.disconnect()
      preference.removeEventListener("change", syncPreference)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  useEffect(() => {
    if (!playing || reduced) return
    const timer = window.setTimeout(() => {
      if (active < steps.length - 1) setActive(active + 1)
      else setPlaying(false)
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [active, playing, reduced])

  const select = (index: number) => {
    autoStarted.current = true
    setPlaying(false)
    setActive(index)
  }
  const current = steps[active]

  return <aside ref={root} className="intro-handoff handoff-demo" aria-label="Example coordination flow" data-playing={playing}>
    <div className="handoff-heading"><h2 className="font-heading text-2xl font-medium">One plan,<br />through to completion in the field.</h2><span className="handoff-counter" aria-hidden>{active + 1}<span> / 3</span></span></div>
    <p className="mt-3 text-sm text-muted-foreground">Team coordination flow. Select a step to explore.</p>
    <ol className="handoff-list">{steps.map((step, index) => <li key={step.title} data-passed={index < active}>
      <button type="button" className="handoff-step" aria-pressed={active === index} aria-controls="handoff-output" onClick={() => select(index)}>
        <span className="handoff-node" aria-hidden>{index + 1}</span><span><span className="block font-medium">{step.title}</span><span className="mt-1 block text-sm text-muted-foreground">{step.description}</span></span>
      </button>
    </li>)}</ol>
    <div id="handoff-output" className="handoff-receipt" aria-live="off">
      <div className="handoff-receipt-content" key={active}>
        <h3 className="font-heading text-lg font-medium">{current.document}</h3>
        <p className="handoff-receipt-detail">{current.detail}</p>
        <div className="handoff-receipt-footer"><span>{current.owner}</span><span className="handoff-output-label">{current.output}</span></div>
      </div>
    </div>
    <div className="handoff-controls"><p className="text-xs leading-relaxed text-muted-foreground">Illustration only.<br />Explore each step.</p>
      {ready && !reduced ? <Button variant="ghost" size="sm" onClick={() => {
        autoStarted.current = true
        if (playing) setPlaying(false)
        else { setActive(0); setPlaying(true) }
      }}>{playing ? <><Pause aria-hidden />Pause animation</> : active === 2 ? <><RotateCcw aria-hidden />Replay flow</> : <><Play aria-hidden />Play flow</>}</Button> : <span className="text-xs text-muted-foreground">3 coordination steps</span>}
    </div>
  </aside>
}

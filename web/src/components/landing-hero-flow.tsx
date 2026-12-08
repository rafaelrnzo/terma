"use client"

import { useEffect, useRef, useState } from "react"
import { CheckIcon as Check } from "@phosphor-icons/react/dist/csr/Check"
import { ClipboardTextIcon as ClipboardCheck } from "@phosphor-icons/react/dist/csr/ClipboardText"
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/csr/Pause"
import { PlayIcon as Play } from "@phosphor-icons/react/dist/csr/Play"
import { BroadcastIcon as RadioTower } from "@phosphor-icons/react/dist/csr/Broadcast"
import { PaperPlaneTiltIcon as Send } from "@phosphor-icons/react/dist/csr/PaperPlaneTilt"

const steps = [
  { title: "Zone readings", description: "Check reading sources and times before drafting the plan.", label: "Reading quality", value: "REPLAY", detail: "Sample recordings are kept separate from live measurements.", icon: RadioTower },
  { title: "HSE plan", description: "Review each worker's limits and work-rest schedule.", label: "Plan stage", value: "HSE REVIEW", detail: "Plans must be checked before approval.", icon: ClipboardCheck },
  { title: "Crew instructions", description: "The foreman receives instructions and reports on execution.", label: "Follow-up", value: "AWAITING NOTES", detail: "Execution notes form the basis for HSE verification.", icon: Send },
]

export function LandingHeroFlow() {
  const root = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [reduced, setReduced] = useState(true)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => { setReduced(preference.matches); if (preference.matches) setPlaying(false) }
    sync()
    setReady(true)
    preference.addEventListener("change", sync)
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying(false)
      else if (!started.current && !preference.matches && !document.hidden) { started.current = true; setPlaying(true) }
    }, { threshold: 0.45 })
    if (root.current) observer.observe(root.current)
    const onVisibility = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener("visibilitychange", onVisibility)
    return () => { observer.disconnect(); preference.removeEventListener("change", sync); document.removeEventListener("visibilitychange", onVisibility) }
  }, [])

  useEffect(() => {
    if (!playing || reduced) return
    const timer = window.setTimeout(() => {
      if (active < steps.length - 1) setActive(active + 1)
      else setPlaying(false)
    }, 2200)
    return () => window.clearTimeout(timer)
  }, [active, playing, reduced])

  const select = (index: number) => { started.current = true; setPlaying(false); setActive(index) }
  const current = steps[active]

  return <div ref={root} className="hero-flow" role="group" aria-label="Interactive illustration of the TERMA flow" data-playing={playing} data-step={active}>
    <div className="hero-flow-steps" aria-label="Select a flow stage">{steps.map((step, index) => {
      const Icon = step.icon
      return <button key={step.title} type="button" aria-pressed={active === index} aria-controls="hero-flow-output" onClick={() => select(index)} className="hero-flow-step"><span className="hero-flow-node" aria-hidden>{active > index ? <Check size={15} /> : <Icon size={17} />}</span><span>{step.title}</span></button>
    })}</div>
    <div className="hero-flow-output" id="hero-flow-output">
      <div className="hero-flow-output-top"><span>Sample workflow</span><span>{active + 1} / {steps.length}</span></div>
      <div className="hero-flow-output-body" key={active}><div><p>{current.label}</p><strong>{current.value}</strong><span>{current.detail}</span></div><div className="hero-flow-mini" aria-hidden><i /><i /><i /></div></div>
      <p className="hero-flow-description">{current.description}</p>
    </div>
    <div className="hero-flow-controls"><span>Work safety coordination flow</span>{ready && !reduced && <button type="button" onClick={() => { started.current = true; if (playing) setPlaying(false); else { setActive(0); setPlaying(true) } }}>{playing ? <><Pause size={14} aria-hidden />Pause</> : <><Play size={14} aria-hidden />Replay</>}</button>}</div>
  </div>
}

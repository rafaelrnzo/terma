"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight"
import { CheckIcon as Check } from "@phosphor-icons/react/dist/csr/Check"
import project from "../../public/images/terma-project-diorama-blue.png"

const areas = [
  { name: "Work area", position: "work", title: "Know the heat in every area.", description: "Review heat readings per zone and the quality of their sources before drafting plans.", href: "/pengukuran", action: "View measurements" },
  { name: "Crew coordination", position: "crew", title: "One plan for one crew.", description: "HSE reviews the plan. The foreman receives instructions and records their execution.", href: "/instruksi", action: "View foreman instructions" },
  { name: "Rest area", position: "rest", title: "Rest is part of the plan.", description: "Trace each worker's work–rest schedule, then compare it with actual durations.", href: "/rencana", action: "View work plans" },
]

export function LandingSite() {
  const [active, setActive] = useState(0)
  const [failed, setFailed] = useState(false)
  const area = areas[active]

  return <div className="landing-site" role="group" aria-label="Explore the TERMA project illustration">
    <figure>
    <div className="landing-site-scene" data-image-failed={failed || undefined}>
      <Image src={project} alt="Miniature construction project with a building, work crews, and a blue-roofed rest shelter." priority sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) calc(100vw - 96px), (max-width: 1360px) 53vw, 712px" onError={() => setFailed(true)} />
      {failed && <p className="landing-site-fallback">The illustration could not be loaded. You can still explore the three areas below.</p>}
      <div className="landing-site-pins" hidden={failed}>
        {areas.map((item, index) => <button key={item.position} type="button" className={`site-pin site-pin-${item.position}`} aria-label={`Explore ${item.name.toLowerCase()}`} aria-pressed={active === index} aria-controls="site-area-detail" onClick={() => setActive(index)}>{index + 1}</button>)}
      </div>
    </div>
    <figcaption className="landing-site-caption">Project illustration · not a map or live data</figcaption>
    </figure>
    <div className="landing-site-choices" role="group" aria-label="Choose an area to learn about features">
      {areas.map((item, index) => <button key={item.position} type="button" aria-pressed={active === index} aria-controls="site-area-detail" onClick={() => setActive(index)} className="landing-site-choice">
        <span className="site-choice-number" aria-hidden>{active === index ? <Check size={14} /> : index + 1}</span>{item.name}
      </button>)}
    </div>
    <div id="site-area-detail" key={active} className="landing-site-detail" aria-live="polite" aria-atomic="true">
      <h2>{area.title}</h2>
      <p>{area.description}</p>
      <Link href={area.href}>{area.action}<ArrowRight size={16} aria-hidden /></Link>
    </div>
  </div>
}

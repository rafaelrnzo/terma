"use client"

import { DropIcon } from "@phosphor-icons/react/dist/csr/Drop"
import { MagnifyingGlassPlusIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlassPlus"
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlassMinus"
import { Button } from "@/components/ui/button"

export function WetBulbInspection({ inspecting, onInspect }: { inspecting: boolean; onInspect: () => void }) {
  return <Button variant="outline" size="sm" className="font-sans tracking-normal" aria-pressed={inspecting} onClick={onInspect}>{inspecting ? <MagnifyingGlassMinusIcon /> : <MagnifyingGlassPlusIcon />}{inspecting ? "Back to Station" : "Zoom in on wet bulb"}</Button>
}

export function StationAnatomy() {
  return <section className="iot-station-anatomy" aria-label="Station measuring parts">
    <h4>Three measuring parts</h4>
    <dl><div><dt>Black globe</dt><dd>The black globe stays dry and captures the effect of radiant heat.</dd></div>
      <div><dt>Natural wet bulb</dt><dd>A sensor with a wet wick sits in the air. The end of the wick dips into water in the reservoir.</dd></div>
      <div><dt>Air temperature &amp; humidity</dt><dd>The sensor sits inside a layered shield, separate from the reservoir.</dd></div></dl>
    <p className="iot-cutaway-note"><DropIcon size={15} />The reservoir is shown in cutaway to reveal the submerged end of the wick.</p>
  </section>
}

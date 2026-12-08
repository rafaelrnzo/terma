import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { Button } from "@/components/ui/button"
import { Wordmark } from "@/components/wordmark"
import { LandingHandoff } from "@/components/landing-handoff"
import { LandingMotion } from "@/components/landing-motion"
import { LandingHeroFlow } from "@/components/landing-hero-flow"
import { DeviceEcosystem } from "@/components/device-ecosystem"
import { LandingSite } from "@/components/landing-site"
import { QualityBadge, StatusChip } from "@/components/status"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export const metadata: Metadata = {
  title: "TERMA · Understand the occupational heat exposure workflow",
  description: "Explore TERMA's features and workflow: worker data, acclimatisation, heat measurement, work-rest plans, foreman instructions, verification, and reports.",
}

const stages = [
  {
    title: "Set up the starting conditions",
    description: "Know who is working, their assignments, and the heat reading sources on site.",
    steps: [
      { no: 1, title: "Worker data & assignments", description: "Import worker and attendance CSVs. Browse crews, tasks, zones, and each worker's profile.", href: "/impor" },
      { no: 2, title: "History & acclimatisation", description: "Review acclimatisation candidates and confirm exposure history before calculating plans.", href: "/paparan" },
      { no: 3, title: "Heat measurement", description: "Record or import WBGT/ISBB per zone and hour. Distinguish measurements, replay, forecasts, and data not yet available.", href: "/monitoring?tab=isbb" },
    ],
  },
  {
    title: "Decide the work plan",
    description: "HSE checks each worker's needs before the plan is passed to the foreman.",
    steps: [
      { no: 4, title: "Plans & HSE approval", description: "See daily limits, hourly work-rest schedules, and the reasoning behind each calculation. Change assignments or approve the reviewed plan version.", href: "/rencana" },
      { no: 5, title: "Instructions for foremen", description: "Prepare a message per crew, record manual distribution, then ask the foreman to acknowledge receipt. Messages are available as a preview for manual sharing.", href: "/instruksi" },
    ],
  },
  {
    title: "Record through to verification",
    description: "Keep what was planned, what was reported, and what HSE has checked separate.",
    steps: [
      { no: 6, title: "Execution & verification", description: "Foremen record actual durations and their crew's actions. HSE checks the reports and records the verification result.", href: "/tindakan" },
      { no: 7, title: "Reports & activity trail", description: "Read the summary for the selected date, follow-ups, and activity history. Print reports to review execution results.", href: "/laporan" },
    ],
  },
]

const roles = [
  { name: "Data officer", purpose: "Prepares the basis for plans.", tasks: "Enters workers, assignments, attendance, and heat readings. Checks for incomplete data.", output: "Initial data for HSE review." },
  { name: "HSE officer", purpose: "Reviews and makes decisions.", tasks: "Confirms acclimatisation, reviews plans, gives approval, and verifies foreman reports.", output: "Reviewed plans and checked follow-ups." },
  { name: "Foreman", purpose: "Connects the plan with execution.", tasks: "Receives instructions for their crew, acknowledges receipt, then records actual durations and actions.", output: "Execution reports for HSE verification." },
]

const questions = [
  { question: "Where does the work start?", answer: "Open Worker data and add identities with their initial assignments. Then create a draft shift, choose the date and participants, and continue preparation from the shift page." },
  { question: "When is a shift considered finished?", answer: "HSE approves all plans and publishes the shift. Foremen receive instructions and report execution. Once all actions are verified, HSE closes the shift and the final report is locked." },
  { question: "How do changes to worker data affect shifts?", answer: "Master data changes apply from the next shift. Each shift stores its own participants and assignments. Workers with history can be archived; shift records remain available." },
  { question: "What is the connection and storage status?", answer: "Data is stored in this browser and is not yet synced across devices. Sensor, RFID and BLE connections, server authentication, and field rule validation are the next integration stages. Device status is available in the IoT devices menu." },
  { question: "How are instructions shared?", answer: "HSE copies or prepares a message per crew and records the distribution manually. Foremen acknowledge receipt separately before recording execution." },
]

export default function Home() {
  return <div className="intro-shell">
    <LandingMotion />
    <a href="#main-content" className="skip-link">Skip navigation to main content</a>
    <header className="intro-header">
      <Wordmark href="/" />
      <nav aria-label="Introduction" className="landing-nav">
        <a href="#peran">Who it’s for</a>
        <a href="#cara-kerja">How it works</a>
        <a href="#pertanyaan">FAQ</a>
      </nav>
      <Button asChild variant="outline" className="intro-header-action"><Link href="/ringkasan">Open workspace<ArrowRight aria-hidden /></Link></Button>
    </header>
    <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="intro-hero" aria-labelledby="intro-title">
        <div className="intro-copy">
          <h1 id="intro-title">Working in the heat.<br /><span>Plans stay clear.</span></h1>
          <p className="intro-description">TERMA brings worker data, heat readings, and follow-ups together into work-rest plans that HSE can review and foremen can carry out.</p>
          <Button asChild size="lg" className="intro-hero-action"><Link href="/ringkasan">Enter the workspace<ArrowRight className="shrink-0" aria-hidden /></Link></Button>
          <p className="intro-hero-note">Worker data → draft shift → execution → final report.</p>
        </div>
        <LandingHeroFlow />
        <div className="intro-hero-track" aria-hidden="true"><span>Field data</span><i /><span>HSE plan</span><i /><span>Crew execution</span></div>
      </section>
      <section className="landing-product" aria-labelledby="product-title">
        <div className="landing-product-heading"><h2 id="product-title">One site, three connected things.</h2><p>Get to know the work areas, crew routes, and rest areas before opening a plan. This illustration uses a sample site, with no worker tracking.</p></div>
        <LandingSite />
      </section>
      <section className="landing-section" aria-labelledby="iot-title"><div className="landing-device-intro"><p className="eyebrow">THERMAL EXPOSURE & RENAL MONITORING ASSISTANT</p><h2 id="iot-title">Three devices. One personal plan.</h2><p>Heat data per zone, visits to drinking stations, and rotating bands for the most at-risk workers. TERMA connects them with HSE approval and clinic follow-up. The specifications below are a proposal draft; live integration is still in development.</p></div><DeviceEcosystem /><Link href="/perangkat" className="panel-link mt-5">Explore the IoT ecosystem<ArrowRight size={16} /></Link></section>
      <section id="peran" className="landing-section" aria-labelledby="roles-title">
        <div className="landing-section-heading">
          <h2 id="roles-title">Every role knows the next step.</h2>
          <p>For teams on a single construction project site. The data officer prepares the basis, HSE reviews plans, and foremen record their crew’s execution.</p>
        </div>
        <div className="landing-team">
          <div className="landing-roles">{roles.map(role => <article key={role.name}><h3>{role.name}</h3><p className="mt-2 font-medium">{role.purpose}</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{role.tasks}</p><p className="mt-3 text-sm leading-relaxed"><span className="text-muted-foreground">Output: </span>{role.output}</p></article>)}</div>
          <LandingHandoff />
        </div>
      </section>
      <section id="cara-kerja" className="landing-section" aria-labelledby="how-title">
        <div className="landing-section-heading">
          <h2 id="how-title">From field data<br />to the shift report.</h2>
          <p>Start from the shift list. Prepare participants and field data, publish the plan, then close it once execution is verified.</p>
        </div>
        <div className="landing-stages">{stages.map(stage => <div key={stage.title} className="landing-stage">
          <div><h3>{stage.title}</h3><p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">{stage.description}</p></div>
          <ol start={stage.steps[0].no}>{stage.steps.map(step => <li key={step.href}><Link href={step.href} className="landing-step" aria-label={`Open ${step.title}`}><span className="landing-step-number" aria-hidden>{step.no}</span><span className="font-medium">{step.title}</span><ArrowRight className="ml-auto size-4 shrink-0 text-primary" aria-hidden /></Link></li>)}</ol>
        </div>)}</div>
      </section>
      <section className="landing-example" aria-labelledby="example-title">
        <div><h2 id="example-title">More than a status.<br />Every plan has its reasons.</h2><p className="mt-5 max-w-prose text-base leading-relaxed text-muted-foreground">Worker plans show daily limits, hourly limits, work-rest schedules, and the reasons and suggested changes. HSE still reviews before approving.</p><dl className="landing-explanations"><div><dt>Action status</dt><dd>Describes the follow-up needed, not the worker’s health condition.</dd></div><div><dt>Source quality</dt><dd>Shows the data basis. Missing or stale readings are not treated as safe conditions.</dd></div><div><dt>HSE approval</dt><dd>Recorded for a specific plan version, separate from action status and source quality.</dd></div></dl></div>
        <figure className="landing-plan-example"><figcaption className="text-sm text-muted-foreground">Sample plan information · illustrative data</figcaption><h3 className="mt-6 font-heading text-2xl font-medium">Worker profile</h3><p className="mt-1 text-sm text-muted-foreground">Concrete crew · worker profile</p><dl className="mt-6 divide-y"><div><dt>Action status</dt><dd><StatusChip status="ADAPTASI_DIPERLUKAN" /></dd></div><div><dt>Reading quality</dt><dd><QualityBadge kualitas="REPLAY" /></dd></div><div><dt>Approval</dt><dd className="text-sm font-medium">Approved by HSE</dd></div></dl><p className="mt-5 text-xs leading-relaxed text-muted-foreground">Sample information format, not the latest workspace status. Values and approval follow the plan version of the opened shift.</p><Link href="/ringkasan" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4">Open work shift<ArrowRight className="size-4" aria-hidden /></Link></figure>
      </section>
      <section className="landing-section" aria-labelledby="lifecycle-title"><div className="landing-section-heading"><h2 id="lifecycle-title">A clear start.<br />A recorded finish.</h2><p>Manage workers once, reuse them for every shift. All decisions and reports follow the status of the work in progress.</p></div><ol className="workflow-map"><li><span>01</span><strong>Worker data</strong><p>Add, edit, or archive identities.</p></li><li><span>02</span><strong>Draft shift</strong><p>Choose participants and prepare plans.</p></li><li><span>03</span><strong>Shift in progress</strong><p>Share instructions and record execution.</p></li><li><span>04</span><strong>Shift finished</strong><p>Verify, close, and print the report.</p></li></ol></section>
      <section id="pertanyaan" className="landing-section landing-faq" aria-labelledby="faq-title">
        <div><h2 id="faq-title">Before you start.</h2><p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">Short answers about data, roles, and how to use TERMA.</p></div>
        <Accordion type="single" collapsible>{questions.map((item, index) => <AccordionItem key={item.question} value={String(index)}><AccordionTrigger className="py-5 text-base">{item.question}</AccordionTrigger><AccordionContent className="max-w-prose text-sm leading-relaxed text-muted-foreground">{item.answer}</AccordionContent></AccordionItem>)}</Accordion>
      </section>
      <section className="landing-start" aria-labelledby="start-title">
        <div><h2 id="start-title">Manage a shift.<br />From start to finish.</h2><p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">Start with the work that needs attention, then follow the plan through to the report. You can come back to this page at any time.</p></div>
        <Button asChild size="lg"><Link href="/ringkasan">Open workspace<ArrowRight aria-hidden /></Link></Button>
      </section>
    </main>
    <footer className="intro-footer"><p>TERMA · Thermal Exposure & Renal Monitoring Assistant</p></footer>
  </div>
}

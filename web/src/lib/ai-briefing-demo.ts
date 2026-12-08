export type BriefingKind = "prioritas" | "absensi" | "panas" | "bantuan"

export const DEMO_PROMPTS = [
  { kind: "prioritas", label: "What is this morning shift's priority?" },
  { kind: "absensi", label: "What is the attendance status?" },
  { kind: "panas", label: "What should be checked in the heat readings?" },
] as const

export const DEMO_EVIDENCE = [
  { label: "WBGT reading", value: "29.1 °C", detail: "West Zone · 09:20", tone: "warm" },
  { label: "Attendance", value: "Raya", detail: "No check-in recorded", tone: "quiet" },
  { label: "Shift plan", value: "Pending", detail: "HSE review", tone: "quiet" },
] as const

export const DEMO_BRIEFINGS: Record<BriefingKind, {
  title: string
  summary: string
  points: { label: string; text: string; source: string }[]
}> = {
  prioritas: {
    title: "Morning shift priorities",
    summary: "Start with the heat readings in West Zone, then make sure attendance and the shift plan line up before work begins.",
    points: [
      { label: "Review readings", text: "Sample WBGT reached 29.1 °C at 09:20, up from 27.9 °C at 07:00. Compare it with the latest on-site measurement.", source: "Simulated WBGT reading" },
      { label: "Confirm attendance", text: "Raya has no check-in record in this scenario. Confirm their status before counting shift participants.", source: "Simulated attendance" },
      { label: "Check the plan", text: "The plan is still awaiting HSE review. Review assignments and field conditions before approving.", source: "Simulated shift plan" },
    ],
  },
  absensi: {
    title: "Shift attendance status",
    summary: "In the sample scenario, one worker is scheduled and their check-in has not been recorded.",
    points: [
      { label: "Scheduled worker", text: "Raya is listed on the morning shift. This identity is only part of the simulated scenario.", source: "Simulated schedule" },
      { label: "Not checked in", text: "There is no check-in time for Raya in the sample attendance snapshot. Confirm attendance through the attendance flow before closing the roll.", source: "Simulated attendance" },
      { label: "Next step", text: "If the worker is absent, update the assignments in the shift plan so the participant count stays accurate.", source: "Simulated shift plan" },
    ],
  },
  panas: {
    title: "Heat readings to check",
    summary: "Sample readings in West Zone rose over two hours. Check the latest measurement and whether the work plan still fits that area.",
    points: [
      { label: "Reading change", text: "Sample WBGT changed from 27.9 °C at 07:00 to 29.1 °C at 09:20.", source: "Simulated WBGT reading" },
      { label: "Field validation", text: "Confirm the device and measurement location are correct before using these figures to review the shift.", source: "Simulated device" },
      { label: "Review the plan", text: "Compare the latest conditions with current assignments and HSE decisions.", source: "Simulated shift plan" },
    ],
  },
  bantuan: {
    title: "This question is not available yet",
    summary: "Simulation mode uses sample answers and does not analyse free-form questions yet. Try one of the available questions to see the briefing flow.",
    points: [],
  },
}

export function briefingKindFor(question: string): BriefingKind {
  const text = question.toLocaleLowerCase("en-GB")
  if (/absen|hadir|attendance|present|check-in|pekerja|worker|raya/.test(text)) return "absensi"
  if (/panas|heat|wbgt|isbb|suhu|temperature|zona|zone|sensor|bacaan|reading|cuaca|weather/.test(text)) return "panas"
  if (/prioritas|priorit|shift|rencana|plan|hse|hari ini|today|pagi|morning|briefing/.test(text)) return "prioritas"
  return "bantuan"
}

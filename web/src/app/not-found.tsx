import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return <section className="mx-auto max-w-lg py-16"><h1 className="font-heading text-3xl font-medium">Page not found</h1><p className="mt-4 text-muted-foreground">The address may have changed or is not available yet. Return to the overview to continue your work.</p><Button asChild className="mt-6"><Link href="/ringkasan">Back to overview</Link></Button></section>
}

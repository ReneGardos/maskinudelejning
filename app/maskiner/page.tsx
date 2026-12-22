import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { MachineCatalogue } from "@/components/machine-catalogue"
import { getCatalog } from "@/lib/catalog"
import { isValidDateString } from "@/lib/booking-rules"

import type { Metadata } from "next"
import { SITE_AREA } from "@/lib/site"

export const metadata: Metadata = {
  title: `Maskiner til leje i ${SITE_AREA}`,
  description: `Se alle maskiner til leje: pladevibrator, betonblander, brydehammer og flamingoskærer. Tjek ledighed for din periode og book online i ${SITE_AREA}.`,
  alternates: { canonical: "/maskiner" },
}

export const dynamic = "force-dynamic"

type SearchParams = Promise<{ start?: string; end?: string; q?: string }>

export default async function MachinesPage({ searchParams }: { searchParams: SearchParams }) {
  const { start, end, q } = await searchParams
  const { machines, today, settings } = await getCatalog()
  // Ugyldige datoer ignoreres, så kataloget altid kan vises. Ledighed beregnes i browseren ud fra de optagede perioder.
  const valid = start && end && isValidDateString(start) && isValidDateString(end) && end >= start && start >= today

  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="page-head"><div className="container"><h1>Maskiner til leje</h1><p>Vælg din periode, så ser du, hvad der er ledigt, og hvad det koster.</p></div></section>
      <section className="catalogue-page"><div className="container"><MachineCatalogue machines={machines} today={today} settings={settings} initialStart={valid ? start : ""} initialEnd={valid ? end : ""} initialQuery={(q ?? "").slice(0, 100)} /></div></section>
      <SiteFooter />
    </main>
  )
}

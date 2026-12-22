import Link from "next/link"
import { MachineFinder } from "@/components/machine-finder"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import type { CatalogMachine } from "@/lib/catalog"
import type { PriceSettings } from "@/lib/price-settings"

const days = (value: number) => String(value).replace(".", ",")

export default function HomePage({ machines, today, settings }: { machines: CatalogMachine[]; today: string; settings: PriceSettings }) {
  return (
    <main className="site-shell">
      <SiteHeader />
      <MachineFinder machines={machines} today={today} settings={settings} />

      <section className="h-section" id="saadan">
        <div className="container">
          <h2>Sådan lejer du</h2>
          <ol className="h-steps">
            <li><h3>Vælg dine datoer</h3><p>Du ser med det samme, hvad der er ledigt, og hvad det koster.</p></li>
            <li><h3>Book maskinen</h3><p>Du behøver ikke oprette en konto, og du betaler ikke noget nu.</p></li>
            <li><h3>Hent, eller få leveret</h3><p>Vi gør maskinen klar. Bliver du færdig før tid, betaler du for færre dage.</p></li>
          </ol>
        </div>
      </section>

      <section className="container h-terms">
        <h2>Ingen overraskelser på regningen</h2>
        <dl>
          <div><dt>Ingen gebyrer</dt><dd>Leje, levering og depositum vises, før du booker. Intet miljøtillæg og intet bookinggebyr.</dd></div>
          <div><dt>Billigere i længden</dt><dd>En uge koster {days(settings.weekDays)} dagspriser, og en måned koster {days(settings.monthDays)}. Rabatten trækkes fra af sig selv.</dd></div>
          <div><dt>Planen må ændre sig</dt><dd>Forlæng, aflever før tid, eller afbestil gratis indtil dagen før. Det klarer du selv online.</dd></div>
        </dl>
        <Link href="/booking" className="button button-dark">Ny booking</Link>
      </section>
      <SiteFooter />
    </main>
  )
}

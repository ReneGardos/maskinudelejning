import Link from "next/link"
import { Mark } from "@/components/brand"
import { PriceBoard } from "@/components/price-board"
import { QuickBooking, type QuickMachine } from "@/components/quick-booking"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import type { PriceSettings } from "@/lib/price-settings"
import type { CatalogMachine } from "@/lib/catalog"
import { formatKr, withVat, type Zone } from "@/lib/pricing"

const PROJECTS = [
  { label: "Lægge fliser eller lave indkørsel", match: /plade|komprim|vibrator/i },
  { label: "Støbe fundament eller blande mørtel", match: /betonbland|mørtel/i },
  { label: "Bryde beton, gulv eller fliser op", match: /bryde|nedbryd/i },
  { label: "Isolere sokkel eller terrændæk", match: /flamingo|isoler/i },
  { label: "Bygge terrasse, hegn eller skur", match: /sømpistol/i },
  { label: "Grave ud eller flytte jord", match: /graver|dumper|motorbør/i },
]

export default function HomePage({ machines, zones, today, settings }: { machines: CatalogMachine[]; zones: Zone[]; today: string; settings: PriceSettings }) {
  const quick: QuickMachine[] = machines.map((row) => ({ slug: row.slug, name: row.name, category: row.category, image: row.image, dailyPrice: row.dailyPrice, deliveryAvailable: row.deliveryAvailable, bookedRanges: row.bookedRanges }))
  // Kun opgaver, vi faktisk har en maskine til.
  const projects = PROJECTS.map((project) => ({ ...project, machines: machines.filter((row) => project.match.test(`${row.name} ${row.category}`)) })).filter((project) => project.machines.length > 0)

  return (
    <main className="site-shell">
      <SiteHeader />
      <section className="h-hero">
        <div className="container">
          <h1>Lej maskinen. Slip for at eje den.</h1>
          <p>Vælg dine datoer, og se hele prisen med det samme. Hent i Herning, eller få den leveret.</p>
        </div>
        <Mark className="h-digger" />
      </section>

      <section className="h-booking" id="booking"><div className="container"><div className="booking-card"><QuickBooking machines={quick} zones={zones} today={today} settings={settings} /></div></div></section>

      <section className="h-section" id="maskiner"><div className="container"><PriceBoard machines={machines} settings={settings} /></div></section>

      {projects.length > 0 && (
        <section className="h-section sand" id="projekter">
          <div className="container h-projects">
            <div><h2>Hvad skal du have lavet?</h2><p>Du behøver ikke kende maskinens navn. Find din opgave, og se hvad du skal bruge.</p></div>
            <ul>
              {projects.map((project) => (
                <li key={project.label}>
                  <strong>{project.label}</strong>
                  <div>{project.machines.map((machine) => <Link key={machine.slug} href={`/maskiner/${machine.slug}`}>{machine.name}<small>{formatKr(withVat(machine.dailyPrice))} pr. dag</small></Link>)}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="h-section" id="saadan">
        <div className="container">
          <h2>Sådan lejer du</h2>
          <ol className="h-steps">
            <li><h3>Find din maskine</h3><p>Søg på maskinen, eller vælg opgaven.</p></li>
            <li><h3>Vælg dato og book</h3><p>Kalenderen viser, hvornår maskinen er ledig. Du behøver ikke oprette en konto.</p></li>
            <li><h3>Hent eller få leveret</h3><p>Vi gør maskinen klar. Bliver du færdig før tid, betaler du for færre dage.</p></li>
          </ol>
        </div>
      </section>

      <section className="h-photo">
        <img src="/category-compaction.webp" alt="Pladevibrator i brug på en grusplads" loading="lazy" />
        <div className="h-terms">
          <h2>Ingen overraskelser</h2>
          <dl>
            <div><dt>Hele prisen fra start</dt><dd>Leje, levering og depositum vises, før du booker. Intet miljøtillæg og intet bookinggebyr.</dd></div>
            <div><dt>Billigere, når du lejer længere</dt><dd>En uge koster {String(settings.weekDays).replace(".", ",")} dagspriser, og en måned koster {String(settings.monthDays).replace(".", ",")}. Rabatten trækkes fra af sig selv.</dd></div>
            <div><dt>Planen må gerne ændre sig</dt><dd>Forlæng, aflever før tid, eller afbestil gratis indtil dagen før. Det klarer du selv online.</dd></div>
          </dl>
          <Link href="/booking" className="button button-dark">Ny booking</Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}

"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { ArrowRight } from "lucide-react"
import { DateRangeField } from "@/components/date-range-field"
import { dayCount, daysBetween, formatPeriod, isFree } from "@/lib/availability-rules"
import type { CatalogMachine } from "@/lib/catalog"
import type { PriceSettings } from "@/lib/price-settings"
import { formatKr, withVat } from "@/lib/pricing"
import { billedDays, priceLadder } from "@/lib/rental-price"

// Hvad maskinen bruges til, så kunden ikke behøver kende navnet.
const USES = [
  { label: "Fliser og indkørsel", match: /plade|komprim|vibrator/i },
  { label: "Beton og mørtel", match: /betonbland|mørtel/i },
  { label: "Bryde beton, gulv og fliser op", match: /bryde|nedbryd/i },
  { label: "Isolering af sokkel og terrændæk", match: /flamingo|isoler/i },
  { label: "Terrasse, hegn og skur", match: /sømpistol/i },
  { label: "Grave ud og flytte jord", match: /graver|dumper|motorbør/i },
]
const useFor = (machine: CatalogMachine) => USES.find((use) => use.match.test(`${machine.name} ${machine.category}`))?.label ?? machine.category

/** Forsidens top og maskinliste. Vælger kunden datoer, viser listen ledighed og samlet pris for netop den periode. */
export function MachineFinder({ machines, today, settings }: { machines: CatalogMachine[]; today: string; settings: PriceSettings }) {
  const [start, setStart] = useState("")
  const [end, setEnd] = useState("")
  const [vat, setVat] = useState(true)
  const list = useRef<HTMLElement>(null)
  const chosen = Boolean(start && end)
  const price = (value: number) => vat ? withVat(value) : value
  const labels = priceLadder(1, settings).map((step) => step.label)
  const isAvailable = (machine: CatalogMachine) => isFree(machine.bookedRanges, start, end)
  const rows = chosen ? [...machines].sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a))) : machines
  const freeCount = chosen ? machines.filter(isAvailable).length : 0

  return (
    <>
      <section className="h-hero">
        <div className="container">
          <div className="h-hero-text">
            <h1>Hvad skal du bruge i weekenden?</h1>
            <p>Lej værktøj og maskiner i Herning. Hent selv, eller få det leveret.</p>
            <DateRangeField pill start={start} end={end} today={today} onChange={(from, to) => { setStart(from); setEnd(to) }} onDone={() => list.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />
          </div>
          <img src="/category-compaction.webp" alt="Pladevibrator i brug på en grusplads" />
        </div>
      </section>

      <section className="h-list" id="maskiner" ref={list}>
        <div className="container">
          <header>
            <div aria-live="polite">
              <h2>{chosen ? `${freeCount} af ${machines.length} er ${freeCount === 1 ? "ledig" : "ledige"}` : "Maskiner og priser"}</h2>
              {chosen && <p>{formatPeriod(start, end)}, {dayCount(daysBetween(start, end))}</p>}
            </div>
            <div className="seg" role="group" aria-label="Vis priser">
              <button type="button" className={vat ? "active" : ""} aria-pressed={vat} onClick={() => setVat(true)}>Inkl. moms</button>
              <button type="button" className={vat ? "" : "active"} aria-pressed={!vat} onClick={() => setVat(false)}>Ekskl. moms</button>
            </div>
          </header>
          {!chosen && <div className="h-labels" aria-hidden>{labels.map((label) => <span key={label}>{label}</span>)}</div>}
          <ul className={chosen ? "period" : ""}>
            {rows.map((machine) => {
              const free = chosen && isAvailable(machine)
              const href = !chosen ? `/maskiner/${machine.slug}` : free ? `/booking?maskine=${machine.slug}&start=${start}&end=${end}` : `/maskiner/${machine.slug}`
              return (
                <li key={machine.slug} className={chosen && !free ? "busy" : ""}>
                  <Link href={href}>
                    <img src={machine.image} alt="" loading="lazy" />
                    <span className="h-name"><strong>{machine.name}</strong><small>{useFor(machine)}</small></span>
                    {chosen
                      ? free
                        ? <><span className="h-price"><strong>{formatKr(price(Math.round(billedDays(start, end, settings) * machine.dailyPrice)))}</strong><small>i alt</small></span><span className="button button-dark h-book">Book <ArrowRight size={17} aria-hidden /></span></>
                        : <span className="h-price"><strong>Optaget</strong><small>Se ledige dage</small></span>
                      : priceLadder(machine.dailyPrice, settings).map((step, index) => <span className="h-price" key={step.label}><strong>{formatKr(price(step.price))}</strong>{index === 0 && <small>pr. dag</small>}</span>)}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </>
  )
}

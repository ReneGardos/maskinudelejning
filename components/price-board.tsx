"use client"

import Link from "next/link"
import { useState } from "react"
import type { CatalogMachine } from "@/lib/catalog"
import type { PriceSettings } from "@/lib/price-settings"
import { withVat } from "@/lib/pricing"
import { priceLadder } from "@/lib/rental-price"

/** Pristavlen: alle maskiner og alle priser på én gang. Viser altid moms fra start, så private ser den fulde pris. */
export function PriceBoard({ machines, settings }: { machines: CatalogMachine[]; settings: PriceSettings }) {
  const [vat, setVat] = useState(true)
  const labels = priceLadder(1, settings).map((step) => step.label)
  return (
    <div className="board">
      <div className="board-head">
        <h2>Pristavlen</h2>
        <div className="seg" role="group" aria-label="Vis priser">
          <button type="button" className={vat ? "active" : ""} aria-pressed={vat} onClick={() => setVat(true)}>Inkl. moms</button>
          <button type="button" className={vat ? "" : "active"} aria-pressed={!vat} onClick={() => setVat(false)}>Ekskl. moms</button>
        </div>
      </div>
      <div className="board-labels" aria-hidden><span>Priser i kr.</span>{labels.map((label) => <span key={label}>{label}</span>)}</div>
      <ul>
        {machines.map((machine) => (
          <li key={machine.slug}>
            <Link href={`/maskiner/${machine.slug}`}>
              <img src={machine.image} alt="" loading="lazy" />
              <span className="board-name"><strong>{machine.name}</strong><small>{machine.specs.slice(0, 2).map(([, value]) => value).join(", ")}</small></span>
              {priceLadder(machine.dailyPrice, settings).map((step) => <span className="board-price" key={step.label}><small>{step.label}</small>{(vat ? withVat(step.price) : step.price).toLocaleString("da-DK")}</span>)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

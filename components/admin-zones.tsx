"use client"

import { useEffect, useState } from "react"
import { saveZone } from "@/app/actions/admin"
import { useSave } from "@/components/use-save"
import { DEFAULT_DELIVERY_COST, deliveryCost, type DeliveryCostSettings } from "@/lib/delivery-cost"
import { formatKr, withVat } from "@/lib/pricing"

export type ZoneRow = { id: string; name: string; postalCodes: string; deliveryFee: number; collectionFee: number; active: boolean }

const SETTINGS_KEY = "succes-levering"
const number = (value: string) => Number(value.replace(",", "."))

/** Regner brændstof og tid om til en pris og sætter den ind i formularen. */
function Calculator({ onUse }: { onUse: (price: number) => void }) {
  const [km, setKm] = useState("")
  const [minutes, setMinutes] = useState("")
  const [settings, setSettings] = useState(() => Object.fromEntries(Object.entries(DEFAULT_DELIVERY_COST).map(([key, value]) => [key, String(value).replace(".", ",")])) as Record<keyof DeliveryCostSettings, string>)

  // Timepris, diesel osv. huskes i browseren, så de kun skal skrives én gang.
  useEffect(() => {
    try { const saved = localStorage.getItem(SETTINGS_KEY); if (saved) setSettings((current) => ({ ...current, ...JSON.parse(saved) })) } catch { /* standardtallene bruges */ }
  }, [])
  function change(key: keyof DeliveryCostSettings, value: string) {
    const next = { ...settings, [key]: value }
    setSettings(next)
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)) } catch { /* huskes ikke */ }
  }

  const result = deliveryCost(number(km), number(minutes), { dieselPrice: number(settings.dieselPrice), kmPerLitre: number(settings.kmPerLitre), hourlyRate: number(settings.hourlyRate), loadMinutes: number(settings.loadMinutes) })
  const field = (label: string, value: string, set: (value: string) => void) => <label>{label}<input inputMode="decimal" value={value} onChange={(event) => set(event.target.value)} /></label>

  return (
    <details className="zone-calc">
      <summary>Beregn prisen ud fra afstand</summary>
      <div className="zone-calc-fields">
        {field("Km, én vej", km, setKm)}
        {field("Minutter, én vej", minutes, setMinutes)}
        {field("Timepris (kr.)", settings.hourlyRate, (value) => change("hourlyRate", value))}
        {field("Diesel (kr. pr. liter)", settings.dieselPrice, (value) => change("dieselPrice", value))}
        {field("Km pr. liter", settings.kmPerLitre, (value) => change("kmPerLitre", value))}
        {field("Læsning (min. pr. besøg)", settings.loadMinutes, (value) => change("loadMinutes", value))}
      </div>
      {result ? (
        <>
          <p>{Math.round(result.totalKm)} km og {Math.round(result.totalMinutes)} minutter i alt. Diesel {formatKr(result.fuel)} + tid {formatKr(result.time)} = <strong>{formatKr(result.price)}</strong> ekskl. moms, rundet op.</p>
          <button type="button" className="button button-light" onClick={() => onUse(result.price)}>Brug {formatKr(result.price)}</button>
        </>
      ) : <p className="muted">Skriv afstand og køretid. Vi regner med to ture frem og tilbage: ud med maskinen og hente den igen.</p>}
    </details>
  )
}

function ZoneForm({ zone, onDone }: { zone?: ZoneRow; onDone?: () => void }) {
  const [name, setName] = useState(zone?.name ?? "")
  const [postalCodes, setPostalCodes] = useState(zone?.postalCodes ?? "")
  const [deliveryFee, setDeliveryFee] = useState(String(zone?.deliveryFee ?? 0))
  const [collectionFee, setCollectionFee] = useState(String(zone?.collectionFee ?? 0))
  const [active, setActive] = useState(zone?.active ?? true)
  const { pending, error, saved, run } = useSave(saveZone, () => {
    if (!zone) { setName(""); setPostalCodes(""); setDeliveryFee("0"); setCollectionFee("0"); setActive(true) }
    onDone?.()
  })

  return (
    <form className="admin-form" onSubmit={(event) => { event.preventDefault(); void run({ id: zone?.id, name, postalCodes, deliveryFee, collectionFee, active }) }}>
      <label>Navn<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></label>
      <label>Postnumre (adskilt med komma, eller * for øvrige)<input value={postalCodes} onChange={(e) => setPostalCodes(e.target.value)} required placeholder="7400, 7401, 7410" /></label>
      <Calculator onUse={(price) => { setDeliveryFee(String(Math.ceil(price / 2))); setCollectionFee(String(Math.floor(price / 2))) }} />
      <div className="form-row">
        <label>Køre ud (kr. ekskl. moms)<input type="number" min={0} value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} required /></label>
        <label>Hente igen (kr. ekskl. moms)<input type="number" min={0} value={collectionFee} onChange={(e) => setCollectionFee(e.target.value)} required /></label>
      </div>
      <label className="check-row"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Aktiv</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="button button-dark" disabled={pending}>{pending ? "Gemmer…" : zone ? "Gem zone" : "Opret zone"}</button>{saved && <span className="muted">Gemt</span>}</div>
    </form>
  )
}

export function AdminZones({ zones }: { zones: ZoneRow[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <div className="admin-columns">
      <div className="admin-list">
        {zones.length === 0 && <div className="empty-state"><h2>Ingen zoner endnu</h2><p className="muted">Uden zoner kan kunder ikke vælge levering.</p></div>}
        {zones.map((zone) => (
          <article className="admin-card" key={zone.id}>
            <div className="admin-card-head"><div><strong>{zone.name}</strong>{!zone.active && <span className="status status-cancelled"> Inaktiv</span>}<small>{formatKr(zone.deliveryFee + zone.collectionFee)} ekskl. moms · kunden betaler {formatKr(withVat(zone.deliveryFee + zone.collectionFee))} inkl. moms</small></div>
              <button type="button" className="text-link" onClick={() => setEditing(editing === zone.id ? null : zone.id)}>{editing === zone.id ? "Luk" : "Rediger"}</button></div>
            <p className="muted postal-list">{zone.postalCodes.split(",").join(", ")}</p>
            {editing === zone.id && <ZoneForm zone={zone} onDone={() => setEditing(null)} />}
          </article>
        ))}
      </div>
      <aside className="admin-card"><h2>Ny leveringszone</h2><ZoneForm /></aside>
    </div>
  )
}

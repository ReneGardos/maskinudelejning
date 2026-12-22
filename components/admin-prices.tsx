"use client"

import { type FormEvent, useState } from "react"
import { savePriceSettings } from "@/app/actions/admin"
import { useSave } from "@/components/use-save"
import { deliveryCost } from "@/lib/delivery-cost"
import { allPlaces } from "@/lib/postal-places"
import { parsePriceSettings, type PriceSettings } from "@/lib/price-settings"
import { formatKr, withVat } from "@/lib/pricing"
import { priceLadder } from "@/lib/rental-price"

const text = (value: number) => String(value).replace(".", ",")

/** Regler for langtidspriser og levering, med eksempler der regnes om, mens man skriver. */
export function AdminPrices({ settings, example }: { settings: PriceSettings; example: { name: string; dailyPrice: number } }) {
  const [values, setValues] = useState<Record<string, string>>(() => ({
    weekendDays: text(settings.weekendDays), weekDays: text(settings.weekDays), monthDays: text(settings.monthDays), maxKm: text(settings.maxKm),
    dieselPrice: text(settings.delivery.dieselPrice), kmPerLitre: text(settings.delivery.kmPerLitre), hourlyRate: text(settings.delivery.hourlyRate), loadMinutes: text(settings.delivery.loadMinutes),
  }))
  const [query, setQuery] = useState("")
  const { pending, error, saved, run } = useSave(savePriceSettings)

  let preview: PriceSettings | null = null
  let problem = ""
  try { preview = parsePriceSettings(values) } catch (reason) { problem = reason instanceof Error ? reason.message : "Tjek tallene" }

  const field = (key: string, label: string, hint?: string) => <label key={key}>{label}<input inputMode="decimal" value={values[key]} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} />{hint && <small className="muted">{hint}</small>}</label>
  const needle = query.trim().toLowerCase()
  const places = allPlaces().filter((place) => needle ? `${place.code} ${place.name}`.toLowerCase().includes(needle) : ["7400", "7430", "8600", "7500", "8800", "7100"].includes(place.code)).slice(0, 8)

  function submit(event: FormEvent) { event.preventDefault(); if (!problem) void run(values) }

  return (
    <form className="admin-form price-rules" onSubmit={submit}>
      <section className="admin-card">
        <h2>Rabat for længere leje</h2>
        <p className="muted">Skriv, hvor mange dagspriser perioden højst koster. Gælder alle maskiner og tilbehør.</p>
        <div className="form-row">{field("weekendDays", "En weekend")}{field("weekDays", "En uge")}{field("monthDays", "En måned (30 dage)")}</div>
        {preview && (
          <table className="price-table"><caption>Eksempel: {example.name}</caption><thead><tr><th>Periode</th><th>Ekskl. moms</th><th>Kunden betaler</th></tr></thead>
            <tbody>{priceLadder(example.dailyPrice, preview).map((step) => <tr key={step.label}><td>{step.label}</td><td>{formatKr(step.price)}</td><td>{formatKr(withVat(step.price))}</td></tr>)}</tbody></table>
        )}
      </section>
      <section className="admin-card">
        <h2>Levering</h2>
        <p className="muted">Prisen er diesel og tid for to ture frem og tilbage fra Herning, rundet op til hele 50 kr.</p>
        <div className="form-row">{field("hourlyRate", "Timepris (kr.)")}{field("dieselPrice", "Diesel (kr. pr. liter)")}{field("kmPerLitre", "Km pr. liter")}{field("loadMinutes", "Læsning (min.)")}{field("maxKm", "Længste tur (km)")}</div>
        <label>Se prisen til en by<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Postnummer eller by" /></label>
        {preview && (
          <table className="price-table"><thead><tr><th>By</th><th>Afstand</th><th>Kunden betaler</th></tr></thead>
            <tbody>
              {places.map((place) => {
                const cost = place.km <= preview.maxKm ? deliveryCost(place.km, place.minutes, preview.delivery) : null
                return <tr key={place.code}><td>{place.code} {place.name}</td><td>ca. {place.km} km</td><td>{cost ? formatKr(withVat(cost.price)) : "Ring til os"}</td></tr>
              })}
              {places.length === 0 && <tr><td colSpan={3}>Byen er ikke på listen. Opret en fast pris nedenfor.</td></tr>}
            </tbody></table>
        )}
      </section>
      {(problem || error) && <p className="form-error" role="alert">{problem || error}</p>}
      <div className="form-actions"><button className="button button-dark" disabled={pending || Boolean(problem)}>{pending ? "Gemmer…" : "Gem priser"}</button>{saved && <span className="muted">Gemt. Gælder for nye bookinger.</span>}</div>
    </form>
  )
}

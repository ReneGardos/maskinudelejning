"use client"

import { Check } from "lucide-react"
import { company } from "@/lib/company"
import { FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { checkDiscountCode, createOrder } from "@/app/actions/bookings"
import type { PriceSettings } from "@/lib/price-settings"
import { billedDays } from "@/lib/rental-price"
import { FreeDaysTip } from "@/components/price-ladder"
import { DateRangeField } from "@/components/date-range-field"
import { addDays, bookingHref, dayCount, formatPeriod, isFree, nextFreeStart } from "@/lib/availability-rules"
import { isValidDateString, MAX_ORDER_LINES, rangesOverlap, rentalDays } from "@/lib/booking-rules"
import { calculateOrder, type DiscountCodeRule, findDeliveryZone, formatKr, formatOrderNumber, withVat, type Zone } from "@/lib/pricing"

export type OrderAccessory = { id: string; name: string; description: string; dailyPrice: number; deposit: number }
export type OrderMachine = {
  slug: string; name: string; category: string; image: string; dailyPrice: number; deposit: number; deliveryAvailable: boolean
  accessories: OrderAccessory[]
  bookedRanges: Array<{ startDate: string; endDate: string }>
}

type Line = { key: string; slug: string; ownPeriod: boolean; startDate: string; endDate: string; accessories: Record<string, number> }

type Props = {
  machines: OrderMachine[]
  zones: Zone[]
  today: string
  customerPercent: number
  signedIn: boolean
  settings: PriceSettings
  initialSlugs: string[]
  initialStart: string
  initialEnd: string
  initialDelivery: boolean
  initialPostalCode: string
  defaults: { name: string; email: string; phone: string; company: string }
}

const newKey = () => Math.random().toString(36).slice(2, 10)

export function OrderForm({ machines, zones, today, customerPercent, signedIn, settings, initialSlugs, initialStart, initialEnd, initialDelivery, initialPostalCode, defaults }: Props) {
  const router = useRouter()
  const bySlug = useMemo(() => new Map(machines.map((item) => [item.slug, item])), [machines])

  const [startDate, setStartDate] = useState(initialStart)
  const [endDate, setEndDate] = useState(initialEnd)
  const [lines, setLines] = useState<Line[]>(() => initialSlugs.filter((slug) => bySlug.has(slug)).slice(0, MAX_ORDER_LINES).map((slug) => ({ key: newKey(), slug, ownPeriod: false, startDate: "", endDate: "", accessories: {} })))
  const [delivery, setDelivery] = useState(initialDelivery)
  const [address, setAddress] = useState("")
  const [postalCode, setPostalCode] = useState(initialPostalCode)
  const [codeInput, setCodeInput] = useState("")
  const [code, setCode] = useState<DiscountCodeRule | null>(null)
  const [codeMessage, setCodeMessage] = useState("")
  const [codePending, setCodePending] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState<{ id: string; orderNumber: number | null; total: number } | null>(null)

  const periodOf = (line: Line) => line.ownPeriod ? { startDate: line.startDate, endDate: line.endDate } : { startDate, endDate }
  const validPeriod = (period: { startDate: string; endDate: string }) => isValidDateString(period.startDate) && isValidDateString(period.endDate) && period.endDate >= period.startDate && period.startDate >= today
  const sharedValid = validPeriod({ startDate, endDate })
  // Kalenderen viser en dag som optaget, når mindst én af de valgte maskiner er det.
  const sharedBooked = lines.filter((line) => !line.ownPeriod).flatMap((line) => bySlug.get(line.slug)?.bookedRanges ?? [])

  // Tjek pr. linje. Serveren og databasen tjekker altid selv; dette er kun for at give besked i tide.
  const checked = lines.map((line, index) => {
    const machine = bySlug.get(line.slug)!
    const period = periodOf(line)
    const valid = validPeriod(period)
    const days = valid ? rentalDays(period.startDate, period.endDate) : 0
    const booked = valid && machine.bookedRanges.some((range) => rangesOverlap(period.startDate, period.endDate, range.startDate, range.endDate))
    const duplicate = valid && lines.some((other, otherIndex) => {
      if (otherIndex === index || other.slug !== line.slug) return false
      const otherPeriod = periodOf(other)
      return validPeriod(otherPeriod) && rangesOverlap(period.startDate, period.endDate, otherPeriod.startDate, otherPeriod.endDate)
    })
    const chosen = machine.accessories.filter((item) => (line.accessories[item.id] ?? 0) > 0).map((item) => ({ ...item, quantity: line.accessories[item.id] }))
    return { line, machine, period, valid, days, booked, duplicate, chosen, notDeliverable: delivery && !machine.deliveryAvailable }
  })

  const postalReady = /^\d{4}$/.test(postalCode)
  const zone = delivery && postalReady ? findDeliveryZone(zones, postalCode, settings) : null
  const noZone = delivery && postalReady && !zone

  const quote = calculateOrder({
    lines: checked.map((entry) => ({ days: entry.days, billedDays: entry.valid ? billedDays(entry.period.startDate, entry.period.endDate, settings) : 0, dailyPrice: entry.machine.dailyPrice, machineDeposit: entry.machine.deposit, accessories: entry.chosen.map((item) => ({ dailyPrice: item.dailyPrice, deposit: item.deposit, quantity: item.quantity })) })),
    delivery,
    zone,
    customerPercent,
    code,
    today,
  })

  const blockers = [
    !lines.length && "Tilføj mindst én maskine",
    checked.some((entry) => !entry.valid) && (sharedValid || !lines.some((line) => !line.ownPeriod) ? "Vælg periode for alle maskiner" : "Vælg lejeperiode"),
    checked.some((entry) => entry.booked) && "En maskine er optaget i den valgte periode",
    checked.some((entry) => entry.duplicate) && "Den samme maskine er valgt to gange i overlappende perioder",
    checked.some((entry) => entry.notDeliverable) && "En maskine kan ikke leveres",
    noZone && "Ring til os om levering til det postnummer",
  ].filter(Boolean) as string[]

  useEffect(() => { if (done) window.scrollTo({ top: 0, behavior: "instant" }) }, [done])

  // Valgene følger med, hvis kunden logger ind undervejs.
  const signInHref = `/sign-in?next=${encodeURIComponent(bookingHref({ slug: lines.map((line) => line.slug).join(",") || undefined, start: startDate, end: endDate, postalCode: delivery && postalReady ? postalCode : undefined }))}`

  function updateLine(key: string, change: Partial<Line>) {
    setLines((current) => current.map((line) => line.key === key ? { ...line, ...change } : line))
  }

  function toggleMachine(slug: string) {
    setError("")
    if (lines.some((line) => line.slug === slug)) { setLines((current) => current.filter((line) => line.slug !== slug)); return }
    if (lines.length >= MAX_ORDER_LINES) return
    setLines((current) => [...current, { key: newKey(), slug, ownPeriod: false, startDate: "", endDate: "", accessories: {} }])
  }

  async function applyCode() {
    if (!codeInput.trim()) return
    setCodePending(true); setCodeMessage("")
    try {
      const result = await checkDiscountCode(codeInput)
      if (result.ok) { setCode(result.rule); setCodeInput("") }
      else if (result.unauthorized) router.push("/sign-in?next=/booking")
      else { setCode(null); setCodeMessage(result.error) }
    } catch {
      setCodeMessage("Kunne ikke tjekke koden. Prøv igen.")
    } finally {
      setCodePending(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blockers.length) { setError(`${blockers[0]}.`); return }
    const form = new FormData(event.currentTarget)
    setPending(true); setError("")
    try {
      const result = await createOrder({
        website: String(form.get("website") ?? ""),
        lines: checked.map((entry) => ({ machineSlug: entry.line.slug, startDate: entry.period.startDate, endDate: entry.period.endDate, accessories: entry.chosen.map((item) => ({ id: item.id, quantity: item.quantity })) })),
        customerName: String(form.get("customerName") ?? ""),
        customerEmail: String(form.get("customerEmail") ?? ""),
        customerPhone: String(form.get("customerPhone") ?? ""),
        company: String(form.get("company") ?? ""),
        notes: String(form.get("notes") ?? ""),
        deliveryType: delivery ? "delivery" : "collection",
        deliveryAddress: address,
        deliveryPostalCode: postalCode,
        discountCode: code?.code ?? "",
        acceptTerms: accepted,
      })
      if (result.ok) { setDone({ id: result.id, orderNumber: result.orderNumber, total: result.total }); router.refresh() }
      else if (result.unauthorized) router.push("/sign-in?next=/booking")
      else setError(result.error)
    } catch {
      setError("Der opstod en fejl. Prøv igen om lidt.")
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <section className="order-done" role="status">
        <span className="order-done-mark" aria-hidden><Check size={28} /></span>
        <h1>Tak. Vi har modtaget din booking.</h1>
        <p className="order-done-number">{formatOrderNumber(done.orderNumber)}</p>
        <p>Samlet pris {formatKr(withVat(done.total))} inkl. moms. Maskinen er reserveret til dig, og vi kontakter dig med en bekræftelse. Du kan selv forlænge, aflevere før tid eller afbestille på din bookingside.</p>
        <div className="order-done-actions"><Link href={`/b/${done.id}`} className="button button-dark">Se og ret din booking</Link><Link href="/maskiner" className="text-link">Se flere maskiner</Link></div>
      </section>
    )
  }

  return (
    <form className="order-layout" onSubmit={submit}>
      <div className="order-main">
        <section className="order-step">
          <header><span className="step-number">1</span><h2>Hvilke maskiner?</h2></header>
          <p className="muted">Vælg gerne flere. Priserne er pr. dag.</p>
          <div className="qb-machines">
            {machines.map((machine) => {
              const isOn = lines.some((line) => line.slug === machine.slug)
              const free = sharedValid ? isFree(machine.bookedRanges, startDate, endDate) : null
              return (
                <label key={machine.slug} className={`qb-machine${isOn ? " active" : ""}${free === false ? " busy" : ""}`}>
                  <input type="checkbox" checked={isOn} disabled={!isOn && lines.length >= MAX_ORDER_LINES} onChange={() => toggleMachine(machine.slug)} />
                  <img src={machine.image} alt="" loading="lazy" />
                  <span className="qb-machine-text"><strong>{machine.name}</strong><small><span className="nowrap">{formatKr(withVat(machine.dailyPrice))} inkl. moms</span> <span className="nowrap">{formatKr(machine.dailyPrice)} ekskl. moms</span>{free === false && <span className="qb-badge busy">Optaget</span>}</small></span>
                  <span className="qb-check" aria-hidden><Check size={14} /></span>
                </label>
              )
            })}
          </div>
          {lines.length >= MAX_ORDER_LINES && <p className="muted">Højst {MAX_ORDER_LINES} maskiner pr. booking. Ring til os ved større opgaver.</p>}
        </section>

        <section className="order-step">
          <header><span className="step-number">2</span><h2>Hvornår?</h2></header>
          <DateRangeField start={startDate} end={endDate} today={today} bookedRanges={sharedBooked} onChange={(from, to) => { setStartDate(from); setEndDate(to); setError("") }} />
          {lines.length > 0 && sharedValid && <FreeDaysTip start={startDate} end={endDate} settings={settings} isFree={(until) => isFree(sharedBooked, startDate, until)} onUse={setEndDate} />}
          {checked.map(({ line, machine, period, valid, days, booked, duplicate, chosen, notDeliverable }, index) => (
            <article className={`order-line${booked || duplicate || notDeliverable ? " has-error" : ""}`} key={line.key}>
              <div className="order-line-head">
                <img src={machine.image} alt="" className="order-line-thumb" />
                <div className="order-line-title"><strong>{machine.name}</strong><small>{formatKr(withVat(machine.dailyPrice))} pr. dag inkl. moms{machine.deposit > 0 ? ` · depositum ${formatKr(machine.deposit)}` : ""}</small></div>
                <div className="order-line-price">{valid ? <><strong>{formatKr(withVat(quote.lines[index].subtotal))}</strong><small>{dayCount(days)}, inkl. moms</small></> : <small className="muted">Vælg periode</small>}</div>
              </div>

              <div className="order-line-period">
                {(lines.length > 1 || line.ownPeriod) && <label className="check"><input type="checkbox" checked={line.ownPeriod} onChange={(e) => updateLine(line.key, { ownPeriod: e.target.checked, startDate: line.startDate || startDate, endDate: line.endDate || endDate })} /> Andre datoer for denne maskine</label>}
                {line.ownPeriod && <DateRangeField label={`Periode for ${machine.name}`} start={line.startDate} end={line.endDate} today={today} bookedRanges={machine.bookedRanges} onChange={(from, to) => updateLine(line.key, { startDate: from, endDate: to })} />}
              </div>

              {machine.accessories.length > 0 && (
                <div className="order-accessories">
                  <span className="order-sub">Tilbehør</span>
                  {machine.accessories.map((item) => (
                    <label className="order-accessory" key={item.id}>
                      <span><strong>{item.name}</strong><small>{formatKr(withVat(item.dailyPrice))} pr. dag inkl. moms{item.deposit > 0 ? ` · depositum ${formatKr(item.deposit)}` : ""}{item.description ? ` · ${item.description}` : ""}</small></span>
                      <select value={line.accessories[item.id] ?? 0} onChange={(e) => updateLine(line.key, { accessories: { ...line.accessories, [item.id]: Number(e.target.value) } })} aria-label={`Antal ${item.name}`}>
                        {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n === 0 ? "Ingen" : `${n} stk.`}</option>)}
                      </select>
                    </label>
                  ))}
                  {chosen.length > 0 && valid && <small className="muted">Tilbehør i alt: {formatKr(withVat(quote.lines[index].accessoriesTotal))} inkl. moms</small>}
                </div>
              )}

              {booked && (() => {
                const next = nextFreeStart(machine.bookedRanges, addDays(period.startDate, 1), days)
                const until = next ? addDays(next, days - 1) : ""
                return <p className="form-error" role="alert">Maskinen er optaget i perioden.{next && <> <button type="button" className="text-link" onClick={() => { if (line.ownPeriod) updateLine(line.key, { startDate: next, endDate: until }); else { setStartDate(next); setEndDate(until) } }}>Vælg {formatPeriod(next, until)} i stedet</button></>}</p>
              })()}
              {duplicate && <p className="form-error" role="alert">Samme maskine er valgt i en overlappende periode.</p>}
              {notDeliverable && <p className="form-error" role="alert">Denne maskine kan kun afhentes.</p>}
              <div className="order-line-actions"><button type="button" className="text-link" onClick={() => setLines((current) => current.filter((other) => other.key !== line.key))}>Fjern</button></div>
            </article>
          ))}
        </section>

        <section className="order-step">
          <header><span className="step-number">3</span><h2>Hent selv eller få leveret?</h2></header>
          <div className="choice-row">
            <label className={`choice${!delivery ? " selected" : ""}`}><input type="radio" name="deliveryChoice" checked={!delivery} onChange={() => setDelivery(false)} /><span><strong>Hent selv</strong><small>I Herning. Gratis</small></span></label>
            <label className={`choice${delivery ? " selected" : ""}`}><input type="radio" name="deliveryChoice" checked={delivery} onChange={() => setDelivery(true)} /><span><strong>Levering</strong><small>Vi kører maskinen ud og henter den igen</small></span></label>
          </div>
          {delivery && (
            <>
              <div className="form-row">
                <label>Leveringsadresse<input required minLength={3} maxLength={200} autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
                <label>Postnummer<input required inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="postal-code" value={postalCode} onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))} /></label>
              </div>
              {zone && <p className="muted">Levering, {zone.name}: <strong>{formatKr(withVat(quote.deliveryFee))} inkl. moms</strong>. Vi kører ud og henter igen, samme pris uanset antal maskiner.</p>}
              {noZone && <p className="form-error" role="alert">Leveringen kan ikke regnes ud til det postnummer. Ring til os på {company.phone}, eller hent selv.</p>}
            </>
          )}
        </section>

        <section className="order-step">
          <header><span className="step-number">4</span><h2>Hvem er du?</h2></header>
          {!signedIn && <p className="muted">Du behøver ikke oprette en konto. Har du en, så <Link href={signInHref} className="text-link">log ind</Link> og få dine oplysninger udfyldt.</p>}
          <label className="hp" aria-hidden>Hjemmeside<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className="form-row">
            <label>Navn<input name="customerName" required minLength={2} maxLength={100} autoComplete="name" defaultValue={defaults.name} /></label>
            <label>Firma (valgfrit)<input name="company" maxLength={120} autoComplete="organization" defaultValue={defaults.company} /></label>
          </div>
          <div className="form-row">
            <label>E-mail<input name="customerEmail" type="email" required maxLength={254} autoComplete="email" defaultValue={defaults.email} /></label>
            <label>Telefon<input name="customerPhone" type="tel" required autoComplete="tel" defaultValue={defaults.phone} /></label>
          </div>
          <label>Besked (valgfrit)<textarea name="notes" rows={3} maxLength={1000} placeholder="Fx hvornår du henter, eller hvor vi kan køre ind" /></label>
        </section>
      </div>

      <aside className="order-summary" id="oversigt" aria-live="polite">
        <h2>Oversigt</h2>
        {checked.length === 0 ? <p className="muted">Tilføj maskiner for at se prisen.</p> : (
          <div className="summary-lines">
            {checked.map((entry, index) => (
              <div className="summary-row" key={entry.line.key}><span>{entry.machine.name}{entry.valid ? <small>{dayCount(entry.days)}{entry.chosen.length ? ` · ${entry.chosen.length} tilbehør` : ""}</small> : <small>Mangler periode</small>}</span><span>{formatKr(quote.lines[index].subtotal + quote.lines[index].saved)}</span></div>
            ))}
          </div>
        )}
        <div className="summary-totals">
          <div className="summary-row"><span>Leje</span><span>{formatKr(quote.subtotal + quote.saved)}</span></div>
          {quote.saved > 0 && <div className="summary-row discount"><span>Rabat for længere leje</span><span>−{formatKr(quote.saved)}</span></div>}
          {delivery && <div className="summary-row"><span>Levering og afhentning</span><span>{zone ? formatKr(quote.deliveryFee) : "–"}</span></div>}
          {quote.discount > 0 && <div className="summary-row discount"><span>Rabat<small>{quote.discountLabel}</small></span><span>−{formatKr(quote.discount)}</span></div>}
          <div className="summary-row"><span>I alt ekskl. moms</span><span>{formatKr(quote.total)}</span></div>
          <div className="summary-row"><span>Moms 25 %</span><span>{formatKr(withVat(quote.total) - quote.total)}</span></div>
          <div className="summary-row summary-total"><span>I alt inkl. moms</span><span>{formatKr(withVat(quote.total))}</span></div>
          {quote.deposit > 0 && <div className="summary-row summary-deposit"><span>Depositum<small>Betales tilbage ved aflevering</small></span><span>{formatKr(quote.deposit)}</span></div>}
        </div>

        {signedIn && <div className="summary-code">
          {code ? (
            <p className="muted">Rabatkode <strong>{code.code}</strong> · <button type="button" className="text-link" onClick={() => { setCode(null); setCodeMessage("") }}>Fjern</button></p>
          ) : (
            <div className="code-row">
              <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Rabatkode" aria-label="Rabatkode" maxLength={40} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void applyCode() } }} />
              <button type="button" className="button" onClick={applyCode} disabled={codePending || !codeInput.trim()}>{codePending ? "…" : "Anvend"}</button>
            </div>
          )}
          {codeMessage && <p className="form-error" role="alert">{codeMessage}</p>}
          {code && quote.codeError && <p className="muted">{quote.codeError}</p>}
          {customerPercent > 0 && <p className="muted">Din faste kunderabat: {customerPercent} %</p>}
        </div>}

        <label className="check"><input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} /> <span>Jeg accepterer <Link href="/handelsbetingelser" target="_blank" className="text-link">handelsbetingelserne</Link> og <Link href="/privatlivspolitik" target="_blank" className="text-link">privatlivspolitikken</Link>.</span></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-orange order-submit" disabled={pending}>{pending ? "Sender booking…" : "Send booking"}</button>
        <p className="muted small-print">Intet betales nu. Bookingen er bindende, når vi har bekræftet den.</p>
      </aside>

      <div className="order-bar">
        <span>{blockers.length ? <small>{blockers[0]}</small> : <><strong>{formatKr(withVat(quote.total))}</strong><small>inkl. moms</small></>}</span>
        <a href="#oversigt" className="button button-dark">Se oversigt</a>
      </div>
    </form>
  )
}

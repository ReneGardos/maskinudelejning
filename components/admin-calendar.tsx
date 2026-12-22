"use client"

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Phone, Plus, Truck, X } from "lucide-react"
import { createBlock, createManualBooking, removeBlock, updateOrderStatus } from "@/app/actions/bookings"
import { DateRangeField } from "@/components/date-range-field"
import { addDays, dayCount, daysBetween, formatDay, formatPeriod, freeDaysFrom, isFree } from "@/lib/availability-rules"
import type { PriceSettings } from "@/lib/price-settings"
import { billedDays } from "@/lib/rental-price"
import type { ActionResult } from "@/lib/action-result"
import { formatKr, formatOrderNumber, withVat } from "@/lib/pricing"

export type CalendarMachine = { slug: string; name: string; image: string; active: boolean; dailyPrice: number; deliveryAvailable: boolean }
export type CalendarEntry = {
  id: string; orderId: string | null; orderNumber: number | null; block: boolean; machineSlug: string; startDate: string; endDate: string; status: string
  customerName: string; customerPhone: string; company: string | null; notes: string | null; delivery: string | null; total: number
}

const DAYS = 28
const WEEKDAY = ["S", "M", "T", "O", "T", "F", "L"]
const MONTHS = ["Januar", "Februar", "Marts", "April", "Maj", "Juni", "Juli", "August", "September", "Oktober", "November", "December"]
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay()
/** Mandagen i samme uge. */
const monday = (day: string) => addDays(day, -((weekday(day) + 6) % 7))

type Draft = { machineSlug: string; startDate: string; endDate: string }

function NewEntry({ draft, machines, entries, today, settings, onDone }: { settings: PriceSettings; draft: Draft; machines: CalendarMachine[]; entries: CalendarEntry[]; today: string; onDone: (message: string) => void }) {
  const [kind, setKind] = useState<"booking" | "block">("booking")
  const [slug, setSlug] = useState(draft.machineSlug)
  const [start, setStart] = useState(draft.startDate)
  const [end, setEnd] = useState(draft.endDate)
  const [delivery, setDelivery] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const machine = machines.find((item) => item.slug === slug)
  const booked = entries.filter((item) => item.machineSlug === slug)
  const free = Boolean(start && end) && isFree(booked, start, end)
  const canDeliver = Boolean(machine?.deliveryAvailable)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!start || !end) { setError("Vælg en periode."); return }
    if (!free) { setError("Maskinen er optaget i perioden."); return }
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "")
    const base = { machineSlug: slug, startDate: start, endDate: end, notes: value("notes") }
    setPending(true); setError("")
    try {
      const result = kind === "block" ? await createBlock(base) : await createManualBooking({ ...base, customerName: value("customerName"), customerPhone: value("customerPhone"), customerEmail: value("customerEmail"), delivery: delivery && canDeliver, deliveryAddress: value("deliveryAddress"), deliveryPostalCode: value("deliveryPostalCode") })
      if (result.ok) onDone(kind === "block" ? "Maskinen er spærret." : "Bookingen er oprettet og bekræftet.")
      else setError(result.error)
    } catch {
      setError("Der opstod en fejl. Prøv igen.")
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="seg" role="group" aria-label="Type">
        <button type="button" className={kind === "booking" ? "active" : ""} aria-pressed={kind === "booking"} onClick={() => setKind("booking")}>Booking</button>
        <button type="button" className={kind === "block" ? "active" : ""} aria-pressed={kind === "block"} onClick={() => setKind("block")}>Spær til service</button>
      </div>
      <label>Maskine<select value={slug} onChange={(event) => { setSlug(event.target.value); setError("") }} required><option value="" disabled>Vælg maskine</option>{machines.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
      <DateRangeField label="Periode" start={start} end={end} today={today} bookedRanges={booked} onChange={(from, to) => { setStart(from); setEnd(to); setError("") }} />
      {kind === "booking" ? (
        <>
          <div className="form-row"><label>Navn<input name="customerName" required minLength={2} maxLength={100} autoComplete="off" /></label><label>Telefon<input name="customerPhone" type="tel" required autoComplete="off" /></label></div>
          <label>E-mail (valgfri)<input name="customerEmail" type="email" autoComplete="off" /></label>
          {canDeliver && <label className="check-row"><input type="checkbox" checked={delivery} onChange={(event) => setDelivery(event.target.checked)} /> Skal leveres</label>}
          {delivery && canDeliver && <div className="form-row"><label>Adresse<input name="deliveryAddress" required minLength={3} maxLength={200} /></label><label>Postnummer<input name="deliveryPostalCode" required inputMode="numeric" pattern="\d{4}" maxLength={4} /></label></div>}
          <label>Note (valgfri)<input name="notes" maxLength={1000} /></label>
          {machine && start && end && free && <p className="muted">{dayCount(daysBetween(start, end))}: {formatKr(withVat(Math.round(billedDays(start, end, settings) * machine.dailyPrice)))} inkl. moms{delivery && canDeliver ? " plus levering" : ""}</p>}
        </>
      ) : <label>Årsag<input name="notes" maxLength={200} placeholder="Fx service eller reparation" /></label>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark" disabled={pending}>{pending ? "Gemmer…" : kind === "block" ? "Spær maskinen" : "Opret booking"}</button>
    </form>
  )
}

export function AdminCalendar({ machines, entries, today, settings }: { settings: PriceSettings; machines: CalendarMachine[]; entries: CalendarEntry[]; today: string }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [from, setFrom] = useState(() => monday(today))
  const [panel, setPanel] = useState<{ type: "new"; draft: Draft } | { type: "entry"; id: string } | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const days = useMemo(() => Array.from({ length: DAYS }, (_, index) => addDays(from, index)), [from])
  const last = days[DAYS - 1]
  const entry = panel?.type === "entry" ? entries.find((item) => item.id === panel.id) : undefined

  useEffect(() => { if (panel) dialog.current?.showModal(); else dialog.current?.close() }, [panel])

  function open(next: NonNullable<typeof panel>) { setError(""); setMessage(""); setPanel(next) }
  function done(text: string) { setPanel(null); setMessage(text); router.refresh() }
  function openNew(machineSlug: string, startDate: string) { open({ type: "new", draft: { machineSlug, startDate, endDate: startDate } }) }

  async function run(action: () => Promise<ActionResult>, text: string) {
    setPending(true); setError("")
    try {
      const result = await action()
      if (result.ok) done(text)
      else setError(result.error)
    } catch {
      setError("Der opstod en fejl. Prøv igen.")
    } finally {
      setPending(false)
    }
  }

  const title = `${MONTHS[Number(from.slice(5, 7)) - 1]}${from.slice(5, 7) !== last.slice(5, 7) ? ` – ${MONTHS[Number(last.slice(5, 7)) - 1].toLowerCase()}` : ""} ${last.slice(0, 4)}`

  return (
    <>
      <div className="cal-head">
        <h1>Kalender</h1>
        <div className="cal-nav">
          <button type="button" className="icon-button" onClick={() => setFrom(addDays(from, -14))} disabled={from <= addDays(today, -60)} aria-label="To uger tilbage"><ChevronLeft size={20} /></button>
          <button type="button" className="chip" onClick={() => setFrom(monday(today))}>I dag</button>
          <button type="button" className="icon-button" onClick={() => setFrom(addDays(from, 14))} aria-label="To uger frem"><ChevronRight size={20} /></button>
          <strong aria-live="polite">{title}</strong>
        </div>
        <button type="button" className="button button-dark" onClick={() => openNew("", "")}><Plus size={18} aria-hidden /> Ny booking</button>
      </div>
      {message && <p className="notice" role="status">{message}</p>}
      {machines.length === 0 ? <div className="empty-state"><h2>Ingen maskiner endnu</h2><p className="muted">Opret en maskine, så vises den her.</p></div> : (
        <div className="cal-scroll" tabIndex={0} aria-label="Bookinger pr. maskine. Kan rulles til siden.">
          <div className="cal" style={{ gridTemplateColumns: `var(--cal-name) repeat(${DAYS}, minmax(var(--cal-day), 1fr))` }}>
            <div className="cal-corner" style={{ gridRow: 1, gridColumn: 1 }}>Maskine</div>
            {days.map((day, index) => <div key={day} style={{ gridRow: 1, gridColumn: index + 2 }} className={`cal-date${day === today ? " today" : ""}${[0, 6].includes(weekday(day)) ? " weekend" : ""}`}><small>{WEEKDAY[weekday(day)]}</small>{Number(day.slice(8))}</div>)}
            {machines.map((machine, row) => {
              const mine = entries.filter((item) => item.machineSlug === machine.slug && item.endDate >= from && item.startDate <= last)
              return (
                <div className="cal-row" key={machine.slug}>
                  <div className="cal-name" style={{ gridRow: row + 2, gridColumn: 1 }}><strong>{machine.name}</strong>{!machine.active && <small>Skjult</small>}</div>
                  {days.map((day, index) => (
                    <button type="button" key={day} style={{ gridRow: row + 2, gridColumn: index + 2 }} className={`cal-cell${day === today ? " today" : ""}${[0, 6].includes(weekday(day)) ? " weekend" : ""}${day < today ? " past" : ""}`}
                      disabled={day < today || !freeDaysFrom(mine, day, 1)} onClick={() => openNew(machine.slug, day)} aria-label={`Ny booking af ${machine.name} ${formatDay(day)}`} />
                  ))}
                  {mine.map((item) => {
                    const first = item.startDate < from ? 0 : daysBetween(from, item.startDate) - 1
                    const until = item.endDate > last ? DAYS - 1 : daysBetween(from, item.endDate) - 1
                    return <button type="button" key={item.id} className={`cal-bar ${item.block ? "block" : item.status}`} style={{ gridRow: row + 2, gridColumn: `${first + 2} / ${until + 3}` }} onClick={() => open({ type: "entry", id: item.id })} aria-label={`${item.customerName}, ${machine.name}, ${formatPeriod(item.startDate, item.endDate)}`}>{item.delivery && <Truck size={14} aria-hidden />}<span>{item.customerName}</span></button>
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}
      <div className="cal-legend"><span><i className="pending" /> Afventer dit svar</span><span><i className="confirmed" /> Bekræftet</span><span><i className="block" /> Spærret</span><span className="muted">Tryk på en tom dag for at oprette en booking.</span></div>

      <dialog ref={dialog} className="sheet" aria-label={panel?.type === "new" ? "Ny booking" : "Booking"} onClose={(event) => { if (event.target === event.currentTarget) setPanel(null) }} onClick={(event) => { if (event.target === event.currentTarget) setPanel(null) }}>
        {panel && (
          <div className="sheet-body">
            <header className="sheet-head"><h2>{panel.type === "new" ? "Ny i kalenderen" : entry?.block ? "Spærring" : formatOrderNumber(entry?.orderNumber)}</h2><button type="button" className="icon-button" onClick={() => setPanel(null)} aria-label="Luk"><X size={20} /></button></header>
            {panel.type === "new" && <NewEntry draft={panel.draft} machines={machines} entries={entries} today={today} settings={settings} onDone={done} />}
            {entry && (
              <div className="cal-detail">
                <h3>{entry.customerName}{entry.company ? `, ${entry.company}` : ""}</h3>
                <dl>
                  <div><dt>Maskine</dt><dd>{machines.find((item) => item.slug === entry.machineSlug)?.name}</dd></div>
                  <div><dt>Periode</dt><dd>{formatPeriod(entry.startDate, entry.endDate)} ({dayCount(daysBetween(entry.startDate, entry.endDate))})</dd></div>
                  {!entry.block && <div><dt>Udlevering</dt><dd>{entry.delivery ? `Leveres til ${entry.delivery}` : "Kunden henter selv"}</dd></div>}
                  {!entry.block && <div><dt>Hele bookingen</dt><dd>{formatKr(withVat(entry.total))} inkl. moms</dd></div>}
                  {entry.notes && <div><dt>Besked</dt><dd>{entry.notes}</dd></div>}
                </dl>
                {error && <p className="form-error" role="alert">{error}</p>}
                <div className="form-actions">
                  {entry.status === "pending" && entry.orderId && <button type="button" className="button button-dark" disabled={pending} onClick={() => run(() => updateOrderStatus(entry.orderId!, "confirmed"), "Bookingen er bekræftet.")}>Bekræft</button>}
                  {entry.customerPhone && <a className="button button-light" href={`tel:${entry.customerPhone.replace(/\s/g, "")}`}><Phone size={16} aria-hidden /> {entry.customerPhone}</a>}
                  {entry.block && <button type="button" className="button button-light" disabled={pending} onClick={() => run(() => removeBlock(entry.id), "Spærringen er ophævet.")}>Ophæv spærring</button>}
                  {!entry.block && entry.orderId && <CancelOrder pending={pending} onConfirm={() => run(() => updateOrderStatus(entry.orderId!, "cancelled"), "Bookingen er annulleret.")} />}
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  )
}

/** Annullering kræver to tryk, så den ikke sker ved en fejl. */
function CancelOrder({ pending, onConfirm }: { pending: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" className="text-link danger" onClick={() => setAsking(true)}>Annuller booking</button>
  return <button type="button" className="button button-danger" disabled={pending} onClick={onConfirm}>Ja, annuller hele bookingen</button>
}

"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { cancelOrderByLink, changeEndDate } from "@/app/actions/bookings"
import { RangeCalendar } from "@/components/range-calendar"
import type { ActionResult } from "@/lib/action-result"
import { dayCount, daysBetween, formatDay, formatPeriod, type Range } from "@/lib/availability-rules"
import { company } from "@/lib/company"
import type { PriceSettings } from "@/lib/price-settings"
import { formatKr, formatOrderNumber, withVat } from "@/lib/pricing"
import { billedDays, freeExtension } from "@/lib/rental-price"

type Line = { id: string; slug: string; name: string; image: string | null; startDate: string; endDate: string; total: number; cancelled: boolean; perDay: number | null; extras: string[]; bookedRanges: Range[] }
export type ManagedOrder = {
  id: string; orderNumber: number | null; status: string; subtotal: number; discountAmount: number; deliveryFee: number; total: number; deposit: number
  delivery: boolean; canCancel: boolean; lines: Line[]
}

const STATUS: Record<string, { title: string; text: string }> = {
  pending: { title: "Vi har modtaget din booking", text: "Maskinen er reserveret til dig. Vi kontakter dig med en bekræftelse." },
  confirmed: { title: "Din booking er bekræftet", text: "Maskinen står klar til dig på startdagen." },
  cancelled: { title: "Bookingen er afbestilt", text: "Du skal ikke gøre mere." },
}

function EndDateEditor({ line, today, settings, pending, onSave, onClose }: { line: Line; today: string; settings: PriceSettings; pending: boolean; onSave: (end: string) => void; onClose: () => void }) {
  const [end, setEnd] = useState(line.endDate)
  const price = (until: string) => Math.round(billedDays(line.startDate, until, settings) * (line.perDay ?? 0))
  const difference = withVat(price(end)) - withVat(price(line.endDate))
  const free = freeExtension(line.startDate, end, settings)
  return (
    <div className="bm-editor">
      <RangeCalendar fixedStart start={line.startDate} end={end} today={today} bookedRanges={line.bookedRanges} onChange={(_, until) => setEnd(until)} />
      <div className="bm-editor-foot">
        {end === line.endDate
          ? <p className="muted">Tryk på den dag, du afleverer maskinen.</p>
          : <p><strong>{end > line.endDate ? "Forlænget" : "Afleveres"} til {formatDay(end)}</strong>: {difference === 0 ? "Prisen er den samme." : difference > 0 ? `Det koster ${formatKr(difference)} mere inkl. moms.` : `Du sparer ${formatKr(-difference)} inkl. moms.`}{end > line.endDate && free ? ` Du kan beholde maskinen til ${formatDay(free)} for samme pris.` : ""}</p>}
        <div className="form-actions"><button type="button" className="button button-dark" disabled={pending || end === line.endDate} onClick={() => onSave(end)}>{pending ? "Gemmer…" : "Gem ny slutdato"}</button><button type="button" className="text-link" onClick={onClose}>Fortryd</button></div>
      </div>
    </div>
  )
}

/** Kundens egen side. Virker uden konto: forlæng, aflever før tid, afbestil eller book igen. */
export function BookingManager({ order, today, settings }: { order: ManagedOrder; today: string; settings: PriceSettings }) {
  const router = useRouter()
  const [editing, setEditing] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const status = STATUS[order.status] ?? STATUS.pending
  const slugs = Array.from(new Set(order.lines.map((line) => line.slug))).join(",")

  async function run(action: () => Promise<ActionResult>, text: string) {
    setPending(true); setError(""); setMessage("")
    try {
      const result = await action()
      if (result.ok) { setMessage(text); setEditing(null); setAsking(false); router.refresh() }
      else setError(result.error)
    } catch {
      setError("Der opstod en fejl. Prøv igen, eller ring til os.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="bm">
      <p className="bm-number">{formatOrderNumber(order.orderNumber)}</p>
      <h1>{status.title}</h1>
      <p>{status.text}</p>
      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {order.lines.map((line) => {
        const canChange = !line.cancelled && line.endDate >= today && line.perDay !== null
        const running = line.startDate <= today && line.endDate > today
        return (
          <article className="order-step" key={line.id}>
            <div className="bm-line">
              {line.image && <img src={line.image} alt="" />}
              <div><h2>{line.name}</h2><p>{formatPeriod(line.startDate, line.endDate)} · {dayCount(daysBetween(line.startDate, line.endDate))}</p>{line.extras.length > 0 && <p className="muted">{line.extras.join(", ")}</p>}</div>
              <strong>{formatKr(withVat(line.total))}</strong>
            </div>
            {canChange && editing !== line.id && (
              <div className="form-actions">
                <button type="button" className="button button-dark" onClick={() => { setEditing(line.id); setMessage(""); setError("") }}>Forlæng eller aflever før</button>
                {running && <button type="button" className="button button-light" disabled={pending} onClick={() => run(() => changeEndDate({ orderId: order.id, lineId: line.id, endDate: today }), order.delivery ? "Maskinen er afmeldt fra i dag. Vi henter den hos dig." : "Maskinen er afmeldt fra i dag. Aflever den i åbningstiden.")}>Jeg er færdig i dag</button>}
              </div>
            )}
            {editing === line.id && <EndDateEditor key={line.endDate} line={line} today={today} settings={settings} pending={pending} onClose={() => setEditing(null)} onSave={(endDate) => run(() => changeEndDate({ orderId: order.id, lineId: line.id, endDate }), `Ny slutdato er ${formatDay(endDate)}`)} />}
          </article>
        )
      })}

      <div className="order-step">
        <div className="summary-totals bm-sum">
          <div className="summary-row"><span>Leje ekskl. moms</span><span>{formatKr(order.subtotal)}</span></div>
          {order.discountAmount > 0 && <div className="summary-row discount"><span>Rabat</span><span>−{formatKr(order.discountAmount)}</span></div>}
          {order.delivery && <div className="summary-row"><span>Levering og afhentning ekskl. moms</span><span>{formatKr(order.deliveryFee)}</span></div>}
          <div className="summary-row summary-total"><span>I alt inkl. moms</span><span>{formatKr(withVat(order.total))}</span></div>
          {order.deposit > 0 && <div className="summary-row summary-deposit"><span>Depositum, betales tilbage</span><span>{formatKr(order.deposit)}</span></div>}
        </div>
        <div className="form-actions bm-actions">
          <Link href={`/booking?maskine=${slugs}`} className="button button-light">Book igen</Link>
          <a href={`tel:${company.phone.replace(/\s/g, "")}`} className="button button-light">Ring {company.phone}</a>
          {order.canCancel && (asking
            ? <button type="button" className="button button-danger" disabled={pending} onClick={() => run(() => cancelOrderByLink(order.id), "Bookingen er afbestilt.")}>Ja, afbestil hele bookingen</button>
            : <button type="button" className="text-link danger" onClick={() => setAsking(true)}>Afbestil gratis</button>)}
        </div>
      </div>
      <p className="muted">Gem adressen på denne side. Den er din nøgle til bookingen, så del den kun med dem, der må ændre den.</p>
    </div>
  )
}

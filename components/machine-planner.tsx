"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, CircleAlert } from "lucide-react"
import { RangeCalendar } from "@/components/range-calendar"
import { addDays, bookingHref, dayCount, daysBetween, formatPeriod, isFree, nextFreeStart, periodPresets, type Range } from "@/lib/availability-rules"
import { formatKr, withVat } from "@/lib/pricing"

type Props = {
  slug: string; dailyPrice: number; deposit: number; deliveryAvailable: boolean
  bookedRanges: Range[]; today: string; initialStart: string; initialEnd: string
  accessories: Array<{ id: string; name: string; dailyPrice: number; deposit: number }>
}

export function MachinePlanner({ slug, dailyPrice, deposit, deliveryAvailable, bookedRanges, today, initialStart, initialEnd, accessories }: Props) {
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialEnd)
  const set = (from: string, to: string) => { setStart(from); setEnd(to) }

  const valid = Boolean(start && end)
  const days = valid ? daysBetween(start, end) : 0
  const free = valid && isFree(bookedRanges, start, end)
  const next = valid && !free ? nextFreeStart(bookedRanges, addDays(start, 1), days) : null
  const ready = valid && free

  return (
    <div className="planner">
      <RangeCalendar start={start} end={end} today={today} bookedRanges={bookedRanges} onChange={set} />
      <div className="planner-summary">
        <div className="chip-row">{periodPresets(today).map((preset) => <button type="button" key={preset.label} className={start === preset.start && end === preset.end ? "chip active" : "chip"} onClick={() => set(preset.start, preset.end)}>{preset.label}</button>)}</div>
        {!valid && <p className="muted">Tryk på en startdag og en slutdag i kalenderen. Så ser du prisen med det samme.</p>}
        {valid && (
          <>
            {free
              ? <p className="availability ok"><Check size={18} aria-hidden /> Ledig {formatPeriod(start, end)}</p>
              : <p className="availability busy"><CircleAlert size={18} aria-hidden /> Optaget i perioden</p>}
            {next && <button type="button" className="button button-light" onClick={() => set(next, addDays(next, days - 1))}>Vælg {formatPeriod(next, addDays(next, days - 1))}</button>}
            {free && (
              <>
                <div className="summary-row"><span>{dayCount(days)} × {formatKr(dailyPrice)}</span><span>{formatKr(days * dailyPrice)} ekskl. moms</span></div>
                <div className="summary-row summary-total"><span>I alt inkl. moms</span><span>{formatKr(withVat(days * dailyPrice))}</span></div>
                {deposit > 0 && <div className="summary-row summary-deposit"><span>Depositum, betales tilbage</span><span>{formatKr(deposit)}</span></div>}
              </>
            )}
          </>
        )}
        {ready || !valid
          ? <Link href={bookingHref({ slug, start: ready ? start : undefined, end: ready ? end : undefined })} className="button button-orange order-submit">{ready ? "Book perioden" : "Gå til booking"} <ArrowRight size={17} aria-hidden /></Link>
          : null}
        <p className="muted small-print">{deliveryAvailable ? "Hent selv i Herning, eller få maskinen leveret." : "Maskinen kan kun hentes i Herning."}{accessories.length > 0 ? " Tilbehør vælger du på næste side." : ""}</p>
      </div>
    </div>
  )
}

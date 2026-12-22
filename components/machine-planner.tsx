"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, CircleAlert } from "lucide-react"
import { RangeCalendar } from "@/components/range-calendar"
import { addDays, bookingHref, dayCount, daysBetween, formatPeriod, isFree, nextFreeStart, periodPresets, type Range } from "@/lib/availability-rules"
import { FreeDaysTip, PriceLadder } from "@/components/price-ladder"
import type { PriceSettings } from "@/lib/price-settings"
import { billedDays } from "@/lib/rental-price"
import { formatKr, withVat } from "@/lib/pricing"

type Props = {
  slug: string; dailyPrice: number; deposit: number; deliveryAvailable: boolean
  bookedRanges: Range[]; today: string; settings: PriceSettings; initialStart: string; initialEnd: string
  accessories: Array<{ id: string; name: string; dailyPrice: number; deposit: number }>
}

export function MachinePlanner({ slug, dailyPrice, deposit, deliveryAvailable, bookedRanges, today, settings, initialStart, initialEnd, accessories }: Props) {
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialEnd)
  const set = (from: string, to: string) => { setStart(from); setEnd(to) }

  const valid = Boolean(start && end)
  const days = valid ? daysBetween(start, end) : 0
  const free = valid && isFree(bookedRanges, start, end)
  const next = valid && !free ? nextFreeStart(bookedRanges, addDays(start, 1), days) : null
  const ready = valid && free
  const rental = valid ? Math.round(billedDays(start, end, settings) * dailyPrice) : 0
  const saved = days * dailyPrice - rental

  /** Vælg en periode ud fra pristabellen: fra den valgte startdag, eller ellers den første ledige. */
  function pickLength(length: number) {
    const weekend = periodPresets(today)[1]
    const from = length === 2 ? nextFreeWeekend(weekend.start) : nextFreeStart(bookedRanges, start || addDays(today, 1), length)
    if (from) set(from, addDays(from, length - 1))
  }
  function nextFreeWeekend(saturday: string) {
    for (let week = 0; week < 52; week++) { const from = addDays(saturday, week * 7); if (isFree(bookedRanges, from, addDays(from, 1))) return from }
    return null
  }

  return (
    <>
    <PriceLadder dailyPrice={dailyPrice} settings={settings} onPick={pickLength} />
    <div className="planner">
      <RangeCalendar start={start} end={end} today={today} bookedRanges={bookedRanges} onChange={set} />
      <div className="planner-summary">
        {!valid && <p className="muted">Tryk på en pris ovenfor, eller vælg startdag og slutdag i kalenderen.</p>}
        {valid && (
          <>
            {free
              ? <p className="availability ok"><Check size={18} aria-hidden /> Ledig {formatPeriod(start, end)}</p>
              : <p className="availability busy"><CircleAlert size={18} aria-hidden /> Optaget i perioden</p>}
            {next && <button type="button" className="button button-light" onClick={() => set(next, addDays(next, days - 1))}>Vælg {formatPeriod(next, addDays(next, days - 1))}</button>}
            {free && (
              <>
                <div className="summary-row"><span>{dayCount(days)}</span><span>{formatKr(days * dailyPrice)}</span></div>
                {saved > 0 && <div className="summary-row discount"><span>Rabat for længere leje</span><span>−{formatKr(saved)}</span></div>}
                <div className="summary-row"><span>I alt ekskl. moms</span><span>{formatKr(rental)}</span></div>
                <div className="summary-row summary-total"><span>I alt inkl. moms</span><span>{formatKr(withVat(rental))}</span></div>
                <FreeDaysTip start={start} end={end} settings={settings} isFree={(until) => isFree(bookedRanges, start, until)} onUse={(until) => setEnd(until)} />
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
    </>
  )
}

"use client"

import { type KeyboardEvent, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { addDays, isBookedDay, isFree, type Range } from "@/lib/availability-rules"

const WEEKDAYS = ["Ma", "Ti", "On", "To", "Fr", "Lø", "Sø"]
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"]
const MAX_MONTHS_AHEAD = 12

/** Dage i en måned, med tomme felter før den 1., så ugen starter mandag. */
function monthGrid(year: number, month: number) {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: Array<string | null> = Array(offset).fill(null)
  for (let day = 1; day <= count; day++) cells.push(new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10))
  return cells
}

type Props = {
  start: string
  end: string
  today: string
  bookedRanges?: Range[]
  onChange: (start: string, end: string) => void
  /** Lejen er i gang: startdagen ligger fast, og kun slutdagen kan ændres. */
  fixedStart?: boolean
}

/**
 * Kalender til lejeperioder. Første tryk vælger startdagen, andet tryk slutdagen.
 * Optagede dage kan ikke vælges, og en periode kan ikke gå hen over dem.
 */
export function RangeCalendar({ start, end, today, bookedRanges = [], onChange, fixedStart = false }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [thisYear, thisMonth] = today.split("-").map(Number)
  const monthsFromToday = (value: string) => { const [y, m] = value.split("-").map(Number); return (y - thisYear) * 12 + m - thisMonth }
  const [offset, setOffset] = useState(() => { const first = fixedStart ? end : start; return first && first >= today ? Math.min(MAX_MONTHS_AHEAD - 1, monthsFromToday(first)) : 0 })
  // Når anchor er sat, mangler kunden at vælge slutdagen.
  const [anchor, setAnchor] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [notice, setNotice] = useState("")

  // Vælges perioden udefra (fx "Weekend"), skifter kalenderen til den rigtige måned.
  const [seenStart, setSeenStart] = useState(start)
  if (start !== seenStart) {
    setSeenStart(start)
    if (start && start >= today) {
      const wanted = monthsFromToday(start)
      if (wanted !== offset) setOffset(Math.min(MAX_MONTHS_AHEAD - 1, wanted))
    }
  }

  const months = [0, 1].map((step) => {
    const date = new Date(Date.UTC(thisYear, thisMonth - 1 + offset + step, 1))
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() }
  })

  function pick(day: string) {
    // Trykker kunden selv i kalenderen, bliver den stående på samme måned.
    if (!fixedStart && !(anchor && anchor === start && day > anchor && isFree(bookedRanges, anchor, day))) setSeenStart(day)
    setNotice("")
    if (fixedStart) {
      if (isFree(bookedRanges, start, day)) onChange(start, day)
      else setNotice("Maskinen er booket af en anden inden den dag. Vælg en tidligere slutdag.")
      return
    }
    // anchor gælder kun, så længe perioden stadig er den, kunden er i gang med (den kan ændres udefra med genveje).
    if (anchor && anchor === start && day > anchor) {
      if (isFree(bookedRanges, anchor, day)) { onChange(anchor, day); setAnchor(null); return }
      setNotice("Der er en optaget dag midt i perioden. Vi har startet forfra fra den dag, du trykkede på.")
    } else if (anchor && anchor === start && day === anchor) { setAnchor(null); return }
    onChange(day, day)
    setAnchor(day)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
    const day = (event.target as HTMLElement).dataset?.day
    if (!step || !day) return
    event.preventDefault()
    // Spring over dage, der ikke kan vælges.
    for (let next = addDays(day, step), tries = 0; tries < 60; next = addDays(next, step), tries++) {
      const button = root.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)
      if (!button) return
      if (!button.disabled) { button.focus(); return }
    }
  }

  const choosingEnd = Boolean(anchor && anchor === start)
  const previewEnd = choosingEnd && hover && hover > start && isFree(bookedRanges, start, hover) ? hover : end

  return (
    <div className="rc" ref={root} onKeyDown={onKeyDown} onMouseLeave={() => setHover(null)}>
      <div className="rc-nav">
        <button type="button" onClick={() => setOffset(offset - 1)} disabled={offset === 0} aria-label="Forrige måned"><ChevronLeft size={20} /></button>
        <span aria-live="polite">{fixedStart ? "Vælg ny slutdag" : !start ? "Vælg startdag" : choosingEnd ? "Vælg slutdag, eller behold én dag" : "Tryk på en dag for at ændre"}</span>
        <button type="button" onClick={() => setOffset(offset + 1)} disabled={offset >= MAX_MONTHS_AHEAD - 1} aria-label="Næste måned"><ChevronRight size={20} /></button>
      </div>
      <div className="rc-months">
        {months.map(({ year, month }) => (
          <div className="rc-month" key={`${year}-${month}`} role="group" aria-label={`${MONTHS[month]} ${year}`}>
            <strong>{MONTHS[month]} {year}</strong>
            <div className="rc-grid">
              {WEEKDAYS.map((name) => <span className="rc-weekday" key={name} aria-hidden>{name}</span>)}
              {monthGrid(year, month).map((day, index) => {
                if (!day) return <span key={`tom-${index}`} />
                const past = day < today || (fixedStart && day < start)
                const booked = isBookedDay(bookedRanges, day)
                const inRange = Boolean(start) && day >= start && day <= previewEnd
                const className = ["rc-day", past && "past", !past && booked && "booked", inRange && "in", inRange && day === start && "first", inRange && day === previewEnd && "last", day === today && "today"].filter(Boolean).join(" ")
                return (
                  <button type="button" key={day} data-day={day} className={className} disabled={past || booked} onClick={() => pick(day)} onMouseEnter={() => setHover(day)}
                    aria-label={`${Number(day.slice(8))}. ${MONTHS[month]} ${year}${booked ? ", optaget" : ""}`} aria-pressed={inRange}>
                    <span>{Number(day.slice(8))}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      {notice && <p className="rc-notice" role="status">{notice}</p>}
      <div className="rc-legend"><span><i className="free" /> Ledig</span><span><i className="booked" /> Optaget</span><span><i className="chosen" /> Din periode</span></div>
    </div>
  )
}

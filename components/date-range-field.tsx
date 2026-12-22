"use client"

import { useMemo, useRef } from "react"
import { ArrowRight, CalendarDays, X } from "lucide-react"
import { RangeCalendar } from "@/components/range-calendar"
import { dayCount, daysBetween, formatPeriod, isFree, periodPresets, type Range } from "@/lib/availability-rules"

type Props = {
  start: string
  end: string
  today: string
  bookedRanges?: Range[]
  onChange: (start: string, end: string) => void
  label?: string
  /** Stor søgepille til forsiden. */
  pill?: boolean
  /** Kaldes, når kunden trykker Færdig med en valgt periode. */
  onDone?: () => void
}

/** Ét felt for hele perioden. Åbner kalenderen som panel nederst på mobil og midt på skærmen på computer. */
export function DateRangeField({ start, end, today, bookedRanges = [], onChange, label = "Lejeperiode", pill = false, onDone }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const presets = useMemo(() => periodPresets(today), [today])
  const chosen = Boolean(start && end)
  const close = () => dialog.current?.close()

  return (
    <div className="drf">
      <button type="button" className={`drf-button${chosen ? " chosen" : ""}${pill ? " pill" : ""}`} onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <CalendarDays size={20} aria-hidden />
        <span>{!pill && <small>{label}</small>}<strong>{chosen ? formatPeriod(start, end) : pill ? "Vælg dine datoer" : "Vælg datoer"}</strong></span>
        {chosen && !pill && <em>{dayCount(daysBetween(start, end))}</em>}
        {pill && <i aria-hidden><ArrowRight size={22} /></i>}
      </button>
      <dialog ref={dialog} className="sheet" aria-label="Vælg lejeperiode" onClick={(event) => { if (event.target === event.currentTarget) close() }}>
        <div className="sheet-body">
          <header className="sheet-head"><h2>Vælg lejeperiode</h2><button type="button" className="icon-button" onClick={close} aria-label="Luk"><X size={20} /></button></header>
          <div className="chip-row">
            {presets.map((preset) => (
              <button type="button" key={preset.label} className={start === preset.start && end === preset.end ? "chip active" : "chip"} disabled={!isFree(bookedRanges, preset.start, preset.end)} onClick={() => onChange(preset.start, preset.end)}>{preset.label}</button>
            ))}
          </div>
          <RangeCalendar start={start} end={end} today={today} bookedRanges={bookedRanges} onChange={onChange} />
        </div>
        <footer className="sheet-foot">
          <span aria-live="polite">{chosen ? <><strong>{formatPeriod(start, end)}</strong><small>{dayCount(daysBetween(start, end))}, begge dage medregnet</small></> : <small>Ingen datoer valgt endnu</small>}</span>
          {chosen && <button type="button" className="text-link" onClick={() => onChange("", "")}>Ryd</button>}
          <button type="button" className="button button-dark" onClick={() => { close(); if (chosen) onDone?.() }}>{chosen ? "Færdig" : "Luk"}</button>
        </footer>
      </dialog>
    </div>
  )
}

// Rabat ved længere leje. Samme regler på serveren og i browseren.
import { addDays, daysBetween } from "@/lib/availability-rules"
import type { PriceSettings } from "@/lib/price-settings"

const isSaturday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() === 6

/**
 * Hvor mange dagspriser koster perioden?
 * En weekend, en uge og en måned har hver sit loft, så det aldrig bliver dyrere pr. dag at beholde maskinen længere.
 */
export function billedDays(start: string, end: string, settings: PriceSettings) {
  const days = daysBetween(start, end)
  if (!(days > 0)) return 0
  const months = Math.floor(days / 30)
  const afterMonths = days - months * 30
  const weeks = Math.floor(afterMonths / 7)
  const rest = afterMonths - weeks * 7
  let restCost = rest
  const restStart = addDays(end, -(rest - 1))
  for (let index = 0; index + 1 < rest; index++) if (isSaturday(addDays(restStart, index))) restCost -= 2 - settings.weekendDays
  restCost = Math.min(restCost, settings.weekDays)
  return months * settings.monthDays + Math.min(settings.monthDays, weeks * settings.weekDays + restCost)
}

/** Findes der en længere periode til samme pris? Returnerer den seneste slutdato, højst 30 dage ud. */
export function freeExtension(start: string, end: string, settings: PriceSettings) {
  const cost = billedDays(start, end, settings)
  let best = end
  for (let extra = 1; extra <= 30; extra++) {
    const candidate = addDays(end, extra)
    if (billedDays(start, candidate, settings) > cost) break
    best = candidate
  }
  return best === end ? null : best
}

/** Priser til pristabellen: én dag, en weekend, en uge og en måned. */
export function priceLadder(dailyPrice: number, settings: PriceSettings) {
  return [
    { label: "1 dag", days: 1, price: dailyPrice },
    { label: "Weekend", days: 2, price: Math.round(dailyPrice * settings.weekendDays) },
    { label: "1 uge", days: 7, price: Math.round(dailyPrice * settings.weekDays) },
    { label: "1 måned", days: 30, price: Math.round(dailyPrice * settings.monthDays) },
  ]
}

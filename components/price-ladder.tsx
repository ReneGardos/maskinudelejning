import { formatDay } from "@/lib/availability-rules"
import type { PriceSettings } from "@/lib/price-settings"
import { formatKr, withVat } from "@/lib/pricing"
import { freeExtension, priceLadder } from "@/lib/rental-price"

/** Prisen for en dag, en weekend, en uge og en måned. Tryk vælger perioden, hvis onPick er givet. */
export function PriceLadder({ dailyPrice, settings, onPick }: { dailyPrice: number; settings: PriceSettings; onPick?: (days: number) => void }) {
  return (
    <div className="ladder">
      {priceLadder(dailyPrice, settings).map((step) => {
        const saves = Math.round((1 - step.price / (step.days * dailyPrice)) * 100)
        const content = <><span>{step.label}</span><strong>{formatKr(withVat(step.price))}</strong><small>{formatKr(step.price)} ekskl. moms</small><em>{saves > 0 ? `Spar ${saves} %` : "Dagspris"}</em></>
        return onPick ? <button type="button" key={step.label} onClick={() => onPick(step.days)}>{content}</button> : <div key={step.label}>{content}</div>
      })}
    </div>
  )
}

/** "Du kan beholde maskinen to dage mere uden at betale ekstra." */
export function FreeDaysTip({ start, end, settings, isFree, onUse }: { start: string; end: string; settings: PriceSettings; isFree: (end: string) => boolean; onUse: (end: string) => void }) {
  if (!start || !end) return null
  const until = freeExtension(start, end, settings)
  if (!until || !isFree(until)) return null
  return <p className="tip">Behold maskinen til <strong>{formatDay(until)}</strong> for samme pris. <button type="button" className="text-link" onClick={() => onUse(until)}>Ja tak</button></p>
}

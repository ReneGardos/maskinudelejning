import { formatKr, withVat } from "@/lib/pricing"

/** Dagspris med og uden moms, lige tydeligt. Private skal kunne se den fulde pris med det samme. */
export function DayPrice({ amount }: { amount: number }) {
  return (
    <div className="dayprice">
      <div><strong>{formatKr(withVat(amount))}</strong><small>inkl. moms</small></div>
      <div><strong>{formatKr(amount)}</strong><small>ekskl. moms</small></div>
      <span>pr. dag</span>
    </div>
  )
}

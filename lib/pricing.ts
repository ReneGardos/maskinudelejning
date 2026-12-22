// Prisregler. Bruges både på serveren (som sandhed) og i formularen (til live-visning), så tallene altid er ens.
// Alle beløb er hele kroner ekskl. moms.

import { deliveryCost } from "@/lib/delivery-cost"
import { findPlace } from "@/lib/postal-places"
import type { PriceSettings } from "@/lib/price-settings"

export type Zone = { id: string; name: string; postalCodes: string; deliveryFee: number; collectionFee: number }

function codesOf(zone: Zone) {
  return zone.postalCodes.split(",").map((code) => code.trim()).filter(Boolean)
}

/**
 * Find leveringsprisen for et postnummer.
 * En fast pris, som udlejeren selv har sat, vinder. Ellers regnes prisen ud fra afstand, brændstof og tid.
 * Kan den ikke det, bruges en eventuel fast pris for øvrige områder ("*").
 */
export function findDeliveryZone(zones: Zone[], postalCode: string, settings: PriceSettings): Zone | null {
  const code = postalCode.trim()
  if (!/^\d{4}$/.test(code)) return null
  const exact = zones.find((zone) => codesOf(zone).includes(code))
  if (exact) return exact
  const place = findPlace(code)
  const cost = place && place.km <= settings.maxKm ? deliveryCost(place.km, place.minutes, settings.delivery) : null
  if (place && cost) return { id: `auto-${code}`, name: place.name, postalCodes: code, deliveryFee: Math.ceil(cost.price / 2), collectionFee: Math.floor(cost.price / 2) }
  return zones.find((zone) => codesOf(zone).includes("*")) ?? null
}

export type QuoteAccessory = { dailyPrice: number; deposit: number; quantity: number }

export const formatKr = (amount: number) => `${amount.toLocaleString("da-DK")} kr.`

// ---- Samlede bookinger (flere maskiner) og rabatter ----

export type DiscountCodeRule = {
  code: string
  kind: "percent" | "amount" | string
  value: number
  minSubtotal: number
  validFrom: string | null
  validUntil: string | null
  maxUses: number | null
  usedCount: number
  active: boolean
}

/** Er rabatkoden gyldig for dette beløb og denne dato? Returnerer rabatten i kr. eller en dansk fejlbesked. */
export function evaluateDiscountCode(rule: DiscountCodeRule, subtotal: number, today: string): { amount: number; label: string } | { error: string } {
  if (!rule.active) return { error: "Rabatkoden er ikke aktiv" }
  if (rule.validFrom && today < rule.validFrom) return { error: "Rabatkoden er ikke gyldig endnu" }
  if (rule.validUntil && today > rule.validUntil) return { error: "Rabatkoden er udløbet" }
  if (rule.maxUses !== null && rule.usedCount >= rule.maxUses) return { error: "Rabatkoden er brugt op" }
  if (subtotal < rule.minSubtotal) return { error: `Rabatkoden kræver en leje på mindst ${formatKr(rule.minSubtotal)}` }
  if (rule.kind === "percent") {
    const percent = Math.min(100, Math.max(0, rule.value))
    return { amount: Math.round((subtotal * percent) / 100), label: `${rule.code} (${percent} %)` }
  }
  return { amount: Math.min(subtotal, Math.max(0, rule.value)), label: `${rule.code} (${formatKr(rule.value)})` }
}

/** billedDays = antal dagspriser efter rabat for weekend, uge og måned (se lib/rental-price.ts). */
export type OrderLineInput = { days: number; billedDays: number; dailyPrice: number; machineDeposit: number; accessories: QuoteAccessory[] }

export type OrderQuote = {
  lines: Array<{ days: number; rental: number; accessoriesTotal: number; subtotal: number; saved: number; deposit: number }>
  /** Hvor meget weekend-, uge- og månedspriserne sparer i alt. */
  saved: number
  subtotal: number
  deliveryFee: number
  discount: number
  discountLabel: string | null
  discountSource: "code" | "customer" | null
  /** Hvorfor en indtastet kode ikke gav rabat (fx udløbet). */
  codeError: string | null
  total: number
  deposit: number
}

/**
 * Pris for en samlet booking. Levering betales én gang for hele bookingen.
 * Rabat gives kun på leje og tilbehør, ikke på levering eller depositum.
 * Kunderabat og rabatkode lægges ikke sammen: den største vinder.
 */
export function calculateOrder(input: {
  lines: OrderLineInput[]
  delivery: boolean
  zone: Zone | null
  customerPercent: number
  code: DiscountCodeRule | null
  today: string
}): OrderQuote {
  const lines = input.lines.map((line) => {
    const perDay = line.accessories.reduce((sum, item) => sum + item.dailyPrice * item.quantity, 0)
    const rental = Math.round(line.billedDays * line.dailyPrice)
    const accessoriesTotal = Math.round(line.billedDays * perDay)
    const deposit = line.machineDeposit + line.accessories.reduce((sum, item) => sum + item.deposit * item.quantity, 0)
    return { days: line.days, rental, accessoriesTotal, subtotal: rental + accessoriesTotal, saved: Math.max(0, line.days * (line.dailyPrice + perDay) - rental - accessoriesTotal), deposit }
  })
  const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0)
  const deposit = lines.reduce((sum, line) => sum + line.deposit, 0)
  const deliveryFee = input.delivery && input.zone && lines.length ? input.zone.deliveryFee + input.zone.collectionFee : 0

  const percent = Math.min(100, Math.max(0, Math.floor(input.customerPercent || 0)))
  const customer = percent > 0 ? { amount: Math.round((subtotal * percent) / 100), label: `Kunderabat (${percent} %)` } : null
  let code: { amount: number; label: string } | null = null
  let codeError: string | null = null
  if (input.code) {
    const result = evaluateDiscountCode(input.code, subtotal, input.today)
    if ("error" in result) codeError = result.error
    else code = result
  }

  let discount = 0
  let discountLabel: string | null = null
  let discountSource: OrderQuote["discountSource"] = null
  if (code && code.amount > 0 && code.amount >= (customer?.amount ?? 0)) { discount = code.amount; discountLabel = code.label; discountSource = "code" }
  else if (customer && customer.amount > 0) { discount = customer.amount; discountLabel = customer.label; discountSource = "customer" }
  if (code && discountSource === "customer") codeError = "Din faste kunderabat er større og bruges i stedet"
  discount = Math.min(discount, subtotal)

  return { lines, saved: lines.reduce((sum, line) => sum + line.saved, 0), subtotal, deliveryFee, discount, discountLabel, discountSource, codeError, total: subtotal - discount + deliveryFee, deposit }
}

export const formatOrderNumber = (orderNumber: number | null | undefined) => orderNumber ? `MU-${orderNumber}` : "MU-?"

// ---- Moms ----

export const VAT_PERCENT = 25
/** Beløb inkl. moms, afrundet til hele kroner. Priser til private skal vises inkl. moms lige så tydeligt som ekskl. moms. */
export const withVat = (amount: number) => Math.round((amount * (100 + VAT_PERCENT)) / 100)

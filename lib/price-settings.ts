import { DEFAULT_DELIVERY_COST, type DeliveryCostSettings } from "@/lib/delivery-cost"

/** Regler for priser, som udlejeren kan rette under "Priser" i administrationen. */
export type PriceSettings = {
  /** En weekend (lørdag og søndag) koster så mange dagspriser. */
  weekendDays: number
  /** En uge koster højst så mange dagspriser. */
  weekDays: number
  /** 30 dage koster højst så mange dagspriser. */
  monthDays: number
  /** Længste afstand én vej, hvor levering prissættes automatisk. */
  maxKm: number
  delivery: DeliveryCostSettings
}

export const DEFAULT_PRICE_SETTINGS: PriceSettings = { weekendDays: 1.5, weekDays: 4, monthDays: 12, maxKm: 100, delivery: DEFAULT_DELIVERY_COST }

const RULES: Array<{ key: string; label: string; min: number; max: number }> = [
  { key: "weekendDays", label: "Weekend", min: 1, max: 2 },
  { key: "weekDays", label: "Uge", min: 1, max: 7 },
  { key: "monthDays", label: "Måned", min: 1, max: 30 },
  { key: "maxKm", label: "Længste afstand", min: 1, max: 400 },
  { key: "dieselPrice", label: "Dieselpris", min: 0, max: 100 },
  { key: "kmPerLitre", label: "Km pr. liter", min: 1, max: 50 },
  { key: "hourlyRate", label: "Timepris", min: 0, max: 5000 },
  { key: "loadMinutes", label: "Læsning", min: 0, max: 240 },
]

/** Kontrollér tallene. Tager både flad form (fra formularen) og den gemte form. Kaster en dansk fejlbesked. */
export function parsePriceSettings(raw: unknown): PriceSettings {
  if (!raw || typeof raw !== "object") throw new Error("Ugyldig forespørgsel")
  const source = raw as Record<string, unknown>
  const flat: Record<string, unknown> = { ...source, ...((source.delivery ?? {}) as Record<string, unknown>) }
  const out: Record<string, number> = {}
  for (const { key, label, min, max } of RULES) {
    const input = flat[key]
    const value = typeof input === "string" && input.trim() ? Number(input.trim().replace(",", ".")) : input
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) throw new Error(`${label} skal være et tal mellem ${min} og ${max}`)
    out[key] = value
  }
  if (out.monthDays < out.weekDays) throw new Error("En måned kan ikke koste mindre end en uge")
  if (out.weekDays < out.weekendDays) throw new Error("En uge kan ikke koste mindre end en weekend")
  return {
    weekendDays: out.weekendDays, weekDays: out.weekDays, monthDays: out.monthDays, maxKm: out.maxKm,
    delivery: { dieselPrice: out.dieselPrice, kmPerLitre: out.kmPerLitre, hourlyRate: out.hourlyRate, loadMinutes: out.loadMinutes },
  }
}

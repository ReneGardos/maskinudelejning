// Leveringspris ud fra brændstof og tid. Alle beløb er ekskl. moms.
// En levering er to ture frem og tilbage: maskinen køres ud, og den hentes igen. Altså fire gange afstanden.

export type DeliveryCostSettings = {
  /** Dieselpris pr. liter inkl. moms, som den står på standeren. */
  dieselPrice: number
  /** Km pr. liter med maskine på traileren. */
  kmPerLitre: number
  /** Pris for chaufførens tid pr. time, ekskl. moms. */
  hourlyRate: number
  /** Minutter til af- eller pålæsning hos kunden, pr. besøg. */
  loadMinutes: number
}

/** Diesel: typisk standerpris i Herning 19. december 2026. Resten er skøn, som kan rettes i administrationen. */
export const DEFAULT_DELIVERY_COST: DeliveryCostSettings = { dieselPrice: 14.69, kmPerLitre: 8, hourlyRate: 350, loadMinutes: 15 }

const ROUND_TO = 50

export function deliveryCost(km: number, minutes: number, settings: DeliveryCostSettings) {
  const valid = km > 0 && minutes > 0 && settings.kmPerLitre > 0 && settings.dieselPrice >= 0 && settings.hourlyRate >= 0 && settings.loadMinutes >= 0
  if (!valid || ![km, minutes, ...Object.values(settings)].every(Number.isFinite)) return null
  const totalKm = km * 4
  const totalMinutes = minutes * 4 + settings.loadMinutes * 2
  const fuel = (totalKm / settings.kmPerLitre) * (settings.dieselPrice / 1.25)
  const time = (totalMinutes / 60) * settings.hourlyRate
  // Rundes op, så prisen altid dækker udgiften.
  return { totalKm, totalMinutes, fuel: Math.round(fuel), time: Math.round(time), price: Math.ceil((fuel + time) / ROUND_TO) * ROUND_TO }
}

import { Truck } from "lucide-react"
import { addDays, formatDay } from "@/lib/availability-rules"

export type TodayLine = { id: string; machineName: string; startDate: string; endDate: string; customerName: string; customerPhone: string; delivery: string | null; confirmed: boolean }

function List({ title, lines, empty }: { title: string; lines: TodayLine[]; empty: string }) {
  return (
    <section>
      <h2>{title} <span>{lines.length}</span></h2>
      {lines.length === 0 ? <p className="muted">{empty}</p> : (
        <ul>{lines.map((line) => (
          <li key={line.id}>
            <strong>{line.machineName}</strong>
            <span>{line.customerName} · <a href={`tel:${line.customerPhone.replace(/\s/g, "")}`}>{line.customerPhone}</a></span>
            {line.delivery && <small><Truck size={14} aria-hidden /> {line.delivery}</small>}
            {!line.confirmed && <small className="status status-pending">Mangler bekræftelse</small>}
          </li>
        ))}</ul>
      )}
    </section>
  )
}

/** Dagens overblik: hvad skal ud, hvad kommer hjem, og hvad skal være klar i morgen. */
export function AdminToday({ lines, today }: { lines: TodayLine[]; today: string }) {
  const tomorrow = addDays(today, 1)
  return (
    <div className="day-overview">
      <List title="Ud i dag" lines={lines.filter((line) => line.startDate === today)} empty="Ingen udleveringer i dag." />
      <List title="Hjem i dag" lines={lines.filter((line) => line.endDate === today)} empty="Ingen maskiner kommer hjem i dag." />
      <List title={`Klar til i morgen, ${formatDay(tomorrow)}`} lines={lines.filter((line) => line.startDate === tomorrow)} empty="Intet at gøre klar." />
    </div>
  )
}

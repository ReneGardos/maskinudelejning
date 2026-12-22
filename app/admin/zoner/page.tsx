import { asc, desc, eq } from "drizzle-orm"
import { requireAdminPage } from "@/lib/session"
import { db } from "@/lib/db"
import { deliveryZone, machine } from "@/lib/db/schema"
import { AdminHeader } from "@/components/admin-header"
import { AdminPrices } from "@/components/admin-prices"
import { getPriceSettings } from "@/lib/settings"
import { AdminZones } from "@/components/admin-zones"

export const dynamic = "force-dynamic"

export default async function AdminZonesPage() {
  await requireAdminPage()
  const [zones, settings, [example]] = await Promise.all([
    db.select().from(deliveryZone).orderBy(asc(deliveryZone.name)),
    getPriceSettings(),
    db.select({ name: machine.name, dailyPrice: machine.dailyPrice }).from(machine).where(eq(machine.active, true)).orderBy(desc(machine.dailyPrice)).limit(1),
  ])
  return (
    <main className="admin-page">
      <AdminHeader current="/admin/zoner" />
      <section className="admin-shell">
        <div className="admin-title"><div><h1>Priser</h1><p className="muted">Lange lejeperioder og levering regnes ud af sig selv efter reglerne her.</p></div></div>
        <AdminPrices settings={settings} example={example ?? { name: "en maskine", dailyPrice: 400 }} />
        <h2 className="admin-sub">Faste leveringspriser</h2>
        <p className="muted">Brug kun disse, hvis et postnummer skal have en anden pris end den beregnede.</p>
        <AdminZones zones={zones.map((zone) => ({ id: zone.id, name: zone.name, postalCodes: zone.postalCodes, deliveryFee: zone.deliveryFee, collectionFee: zone.collectionFee, active: zone.active }))} />
      </section>
    </main>
  )
}

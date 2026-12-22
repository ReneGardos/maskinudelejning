import { and, asc, eq, gte, ne } from "drizzle-orm"
import { AdminCalendar } from "@/components/admin-calendar"
import { AdminHeader } from "@/components/admin-header"
import { addDays } from "@/lib/availability-rules"
import { BLOCK_USER_ID, todayInDenmark } from "@/lib/booking-rules"
import { db } from "@/lib/db"
import { booking, bookingOrder, machine } from "@/lib/db/schema"
import { getPriceSettings } from "@/lib/settings"
import { requireAdminPage } from "@/lib/session"

export const dynamic = "force-dynamic"

export default async function AdminCalendarPage() {
  await requireAdminPage()
  const today = todayInDenmark()
  const [machines, rows, settings] = await Promise.all([
    db.select({ slug: machine.slug, name: machine.name, image: machine.image, active: machine.active, dailyPrice: machine.dailyPrice, deliveryAvailable: machine.deliveryAvailable }).from(machine).orderBy(asc(machine.category), asc(machine.name)),
    db.select({ row: booking, orderNumber: bookingOrder.orderNumber, orderTotal: bookingOrder.total, company: bookingOrder.company })
      .from(booking).leftJoin(bookingOrder, eq(booking.orderId, bookingOrder.id))
      .where(and(ne(booking.status, "cancelled"), gte(booking.endDate, addDays(today, -60)))).orderBy(asc(booking.startDate)),
    getPriceSettings(),
  ])
  return (
    <main className="admin-page">
      <AdminHeader current="/admin/kalender" />
      <section className="admin-shell">
        <AdminCalendar
          today={today}
          settings={settings}
          machines={machines.filter((item) => item.active || rows.some(({ row }) => row.machineSlug === item.slug))}
          entries={rows.map(({ row, orderNumber, orderTotal, company }) => ({
            id: row.id, orderId: row.orderId, orderNumber, block: row.userId === BLOCK_USER_ID, machineSlug: row.machineSlug, startDate: row.startDate, endDate: row.endDate, status: row.status,
            customerName: row.customerName, customerPhone: row.customerPhone, company, notes: row.notes, delivery: row.deliveryType === "delivery" ? `${row.deliveryAddress}, ${row.deliveryPostalCode}` : null, total: orderTotal ?? row.total,
          }))}
        />
      </section>
    </main>
  )
}

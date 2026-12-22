import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { and, eq, gte, inArray, ne } from "drizzle-orm"
import { BookingManager } from "@/components/booking-manager"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { canCancelOrder, todayInDenmark } from "@/lib/booking-rules"
import { db } from "@/lib/db"
import { booking, bookingItem, bookingOrder, machine } from "@/lib/db/schema"
import { getPriceSettings } from "@/lib/settings"

export const dynamic = "force-dynamic"
// Adressen er nøglen til bookingen, så den må ikke havne i Google eller sendes videre til andre sider.
export const metadata: Metadata = { title: "Din booking", robots: { index: false, follow: false }, referrer: "no-referrer" }

export default async function BookingLinkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const [order] = await db.select().from(bookingOrder).where(eq(bookingOrder.id, id)).limit(1)
  if (!order) notFound()
  const today = todayInDenmark()
  const lines = await db.select().from(booking).where(eq(booking.orderId, id)).orderBy(booking.startDate)
  if (!lines.length) notFound()
  const slugs = lines.map((line) => line.machineSlug)
  const [items, machines, others, settings] = await Promise.all([
    db.select().from(bookingItem).where(inArray(bookingItem.bookingId, lines.map((line) => line.id))),
    db.select({ slug: machine.slug, image: machine.image, dailyPrice: machine.dailyPrice }).from(machine).where(inArray(machine.slug, slugs)),
    // Andres bookinger: kun datoer, ingen kundeoplysninger.
    db.select({ id: booking.id, slug: booking.machineSlug, startDate: booking.startDate, endDate: booking.endDate }).from(booking).where(and(inArray(booking.machineSlug, slugs), ne(booking.status, "cancelled"), gte(booking.endDate, today))),
    getPriceSettings(),
  ])
  return (
    <main className="order-page">
      <SiteHeader />
      <section className="order-shell">
        <BookingManager
          today={today}
          settings={settings}
          order={{
            id: order.id, orderNumber: order.orderNumber, status: order.status, subtotal: order.subtotal, discountAmount: order.discountAmount, deliveryFee: order.deliveryFee, total: order.total, deposit: order.deposit,
            delivery: order.deliveryType === "delivery", canCancel: order.status !== "cancelled" && canCancelOrder(lines),
            lines: lines.map((line) => {
              const extras = items.filter((item) => item.bookingId === line.id)
              const found = machines.find((item) => item.slug === line.machineSlug)
              return {
                id: line.id, slug: line.machineSlug, name: line.machineName, image: found?.image ?? null, startDate: line.startDate, endDate: line.endDate, total: line.total, cancelled: line.status === "cancelled",
                perDay: found ? found.dailyPrice + extras.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) : null,
                extras: extras.map((item) => `${item.quantity} × ${item.name}`),
                bookedRanges: others.filter((range) => range.slug === line.machineSlug && range.id !== line.id).map((range) => ({ startDate: range.startDate, endDate: range.endDate })),
              }
            }),
          }}
        />
      </section>
      <SiteFooter />
    </main>
  )
}

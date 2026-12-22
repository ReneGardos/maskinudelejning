'use server'

import { randomUUID } from "crypto"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, pool } from "@/lib/db"
import { accessory, customerDiscount, deliveryZone, discountCode, machine, user } from "@/lib/db/schema"
import { requireAdmin } from "@/lib/session"
import { parseAccessoryInput, parseCustomerDiscountInput, parseDiscountCodeInput, parseMachineInput, parseZoneInput } from "@/lib/admin-rules"
import { ensureImageTable, isJpeg, MAX_IMAGE_BYTES } from "@/lib/machine-images"
import { parsePriceSettings } from "@/lib/price-settings"
import { storePriceSettings } from "@/lib/settings"
import { type ActionResult, errorCode } from "@/lib/action-result"

const FORBIDDEN = "Du har ikke adgang til at ændre dette."

function refreshCatalogue(slug?: string) {
  revalidatePath("/")
  revalidatePath("/maskiner")
  if (slug) revalidatePath(`/maskiner/${slug}`)
  revalidatePath("/admin/maskiner")
  revalidatePath("/admin/zoner")
}

/** Opret eller opdatér en maskine. Adressen (slug) kan ikke ændres bagefter, fordi bookinger peger på den. */
export async function saveMachine(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let input
  try { input = parseMachineInput(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }

  try {
    if (input.id) {
      const [existing] = await db.select({ slug: machine.slug }).from(machine).where(eq(machine.id, input.id)).limit(1)
      if (!existing) return { ok: false, error: "Maskinen findes ikke" }
      await db.update(machine).set({
        name: input.name, category: input.category, description: input.description, dailyPrice: input.dailyPrice, deposit: input.deposit,
        image: input.image, manufacturer: input.manufacturer, model: input.model, specifications: input.specifications,
        active: input.active, deliveryAvailable: input.deliveryAvailable, updatedAt: new Date(),
      }).where(eq(machine.id, input.id))
      refreshCatalogue(existing.slug)
    } else {
      await db.insert(machine).values({
        id: `machine-${input.slug}`, slug: input.slug, name: input.name, category: input.category, description: input.description,
        dailyPrice: input.dailyPrice, deposit: input.deposit, image: input.image, manufacturer: input.manufacturer, model: input.model,
        specifications: input.specifications, active: input.active, deliveryAvailable: input.deliveryAvailable,
      })
      refreshCatalogue(input.slug)
    }
  } catch (error) {
    // 23505 = unique_violation (adressen er i brug)
    if (errorCode(error) === "23505") return { ok: false, error: "Der findes allerede en maskine med den adresse (slug)." }
    throw error
  }
  return { ok: true }
}

export async function saveAccessory(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let input
  try { input = parseAccessoryInput(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }

  const [owner] = await db.select({ slug: machine.slug }).from(machine).where(eq(machine.id, input.machineId)).limit(1)
  if (!owner) return { ok: false, error: "Maskinen findes ikke" }

  if (input.id) {
    const updated = await db.update(accessory).set({
      name: input.name, description: input.description, dailyPrice: input.dailyPrice, deposit: input.deposit, active: input.active, updatedAt: new Date(),
    }).where(eq(accessory.id, input.id)).returning({ id: accessory.id })
    if (!updated.length) return { ok: false, error: "Tilbehøret findes ikke" }
  } else {
    await db.insert(accessory).values({
      id: `accessory-${randomUUID().slice(0, 8)}`, machineId: input.machineId, name: input.name, description: input.description,
      dailyPrice: input.dailyPrice, deposit: input.deposit, active: input.active,
    })
  }
  refreshCatalogue(owner.slug)
  return { ok: true }
}

export async function saveZone(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let input
  try { input = parseZoneInput(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }

  if (input.id) {
    const updated = await db.update(deliveryZone).set({
      name: input.name, postalCodes: input.postalCodes, deliveryFee: input.deliveryFee, collectionFee: input.collectionFee, active: input.active, updatedAt: new Date(),
    }).where(eq(deliveryZone.id, input.id)).returning({ id: deliveryZone.id })
    if (!updated.length) return { ok: false, error: "Zonen findes ikke" }
  } else {
    await db.insert(deliveryZone).values({
      id: `zone-${randomUUID().slice(0, 8)}`, name: input.name, postalCodes: input.postalCodes, deliveryFee: input.deliveryFee, collectionFee: input.collectionFee, active: input.active,
    })
  }
  refreshCatalogue()
  return { ok: true }
}

/** Fast rabat i procent for én kunde. 0 % fjerner rabatten. */
export async function saveCustomerDiscount(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let input
  try { input = parseCustomerDiscountInput(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }

  const [customer] = await db.select({ id: user.id }).from(user).where(eq(user.id, input.userId)).limit(1)
  if (!customer) return { ok: false, error: "Kunden findes ikke" }
  if (input.percent === 0 && !input.note) {
    await db.delete(customerDiscount).where(eq(customerDiscount.userId, input.userId))
  } else {
    await db.insert(customerDiscount).values({ userId: input.userId, percent: input.percent, note: input.note, updatedAt: new Date() })
      .onConflictDoUpdate({ target: customerDiscount.userId, set: { percent: input.percent, note: input.note, updatedAt: new Date() } })
  }
  revalidatePath("/admin/kunder")
  return { ok: true }
}

export async function saveDiscountCode(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let input
  try { input = parseDiscountCodeInput(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }

  const values = {
    code: input.code, kind: input.kind, value: input.value, minSubtotal: input.minSubtotal,
    validFrom: input.validFrom, validUntil: input.validUntil, maxUses: input.maxUses, active: input.active, note: input.note,
  }
  try {
    if (input.id) {
      const updated = await db.update(discountCode).set({ ...values, updatedAt: new Date() }).where(eq(discountCode.id, input.id)).returning({ id: discountCode.id })
      if (!updated.length) return { ok: false, error: "Rabatkoden findes ikke" }
    } else {
      await db.insert(discountCode).values({ id: `code-${randomUUID().slice(0, 8)}`, ...values })
    }
  } catch (error) {
    if (errorCode(error) === "23505") return { ok: false, error: "Der findes allerede en rabatkode med det navn." }
    // 23514 = check_violation, fx et loft under det antal gange, koden allerede er brugt.
    if (errorCode(error) === "23514") return { ok: false, error: "Værdierne er ikke gyldige. Tjek procent, datoer og maks antal brug." }
    throw error
  }
  revalidatePath("/admin/rabatkoder")
  return { ok: true }
}

/** Gem et billede fra telefon eller computer. Browseren har allerede skaleret det ned til en lille JPEG. */
export async function uploadMachineImage(form: FormData): Promise<ActionResult<{ path: string }>> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  const file = form.get("file")
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Vælg et billede" }
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Billedet fylder for meget. Prøv et andet." }
  const bytes = Buffer.from(await file.arrayBuffer())
  if (!isJpeg(bytes)) return { ok: false, error: "Filen er ikke et billede, vi kan bruge" }
  const id = randomUUID()
  await ensureImageTable()
  await pool.query('INSERT INTO "machine_image" ("id", "data") VALUES ($1, $2)', [id, bytes])
  return { ok: true, path: `/api/billede/${id}` }
}

/** Gem reglerne for langtidspriser og levering. Gælder nye bookinger; gamle beholder deres pris. */
export async function savePriceSettings(raw: unknown): Promise<ActionResult> {
  try { await requireAdmin() } catch { return { ok: false, error: FORBIDDEN } }
  let settings
  try { settings = parsePriceSettings(raw) } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Ugyldigt input" } }
  await storePriceSettings(settings)
  refreshCatalogue()
  return { ok: true }
}

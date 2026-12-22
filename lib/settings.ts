import { errorCode } from "@/lib/action-result"
import { pool } from "@/lib/db"
import { DEFAULT_PRICE_SETTINGS, parsePriceSettings, type PriceSettings } from "@/lib/price-settings"

/** Hent prisreglerne. Er de aldrig gemt, bruges standardtallene. */
export async function getPriceSettings(): Promise<PriceSettings> {
  try {
    const result = await pool.query('SELECT "value" FROM "app_setting" WHERE "key" = $1', ["prices"])
    return result.rows.length ? parsePriceSettings(result.rows[0].value) : DEFAULT_PRICE_SETTINGS
  } catch (error) {
    // 42P01 = tabellen findes ikke endnu.
    if (errorCode(error) === "42P01") return DEFAULT_PRICE_SETTINGS
    throw error
  }
}

/** Samme tabel som db/migrations/0006_settings.sql. Oprettes ved første gem, hvis migreringen ikke er kørt. */
export async function storePriceSettings(settings: PriceSettings) {
  await pool.query('CREATE TABLE IF NOT EXISTS "app_setting" ("key" text PRIMARY KEY, "value" jsonb NOT NULL, "updatedAt" timestamp NOT NULL DEFAULT now())')
  await pool.query('INSERT INTO "app_setting" ("key", "value") VALUES ($1, $2::jsonb) ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = now()', ["prices", JSON.stringify(settings)])
}

import { pool } from "@/lib/db"

/** Under grænsen på 1 MB for server actions. */
export const MAX_IMAGE_BYTES = 900 * 1024

export const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

let ready: Promise<unknown> | null = null

/** Samme tabel som db/migrations/0005_machine_images.sql. Oprettes ved første upload, hvis migreringen ikke er kørt. */
export function ensureImageTable() {
  ready ??= pool.query('CREATE TABLE IF NOT EXISTS "machine_image" ("id" text PRIMARY KEY, "data" bytea NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now())').catch((error) => { ready = null; throw error })
  return ready
}

import { pool } from "@/lib/db"
import { errorCode } from "@/lib/action-result"

/** Viser et uploadet maskinbillede. Hvert billede har sit eget id og ændres aldrig, så det kan gemmes i cachen. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 })
  try {
    const result = await pool.query('SELECT "data" FROM "machine_image" WHERE "id" = $1', [id])
    if (!result.rows.length) return new Response(null, { status: 404 })
    return new Response(new Uint8Array(result.rows[0].data), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    })
  } catch (error) {
    // 42P01 = tabellen findes ikke endnu, dvs. der er ikke uploadet nogen billeder.
    if (errorCode(error) === "42P01") return new Response(null, { status: 404 })
    throw error
  }
}

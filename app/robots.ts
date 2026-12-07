import type { MetadataRoute } from "next"
import { company } from "@/lib/company"
import { SITE_URL } from "@/lib/site"

export default function robots(): MetadataRoute.Robots {
  if (company.testMode) return { rules: [{ userAgent: "*", disallow: "/" }] }
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/min-konto", "/booking", "/api/", "/sign-in", "/sign-up", "/glemt-adgangskode", "/nulstil-adgangskode"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

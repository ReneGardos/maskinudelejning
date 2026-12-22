import { getCatalog } from "@/lib/catalog"
import HomePage from "@/components/home-page"
import { JsonLd } from "@/components/json-ld"
import { company } from "@/lib/company"
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site"

export const dynamic = "force-dynamic"

export default async function Page() {
  const catalog = await getCatalog()
  // Virksomhed og katalog til Google. Adresse og telefon tilføjes, når de rigtige firmaoplysninger er indsat i lib/company.ts.
  const business = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#virksomhed`,
    name: SITE_NAME,
    url: SITE_URL,
    image: absoluteUrl("/maskiner-hero.webp"),
    description: "Udlejning af pladevibrator, betonblander, brydehammer og flamingoskærer til private og erhverv.",
    areaServed: { "@type": "AdministrativeArea", name: "Midtjylland" },
    ...(company.cvr.startsWith("[") ? {} : { telephone: company.phone, email: company.email, address: { "@type": "PostalAddress", streetAddress: company.address.split(",")[0], addressCountry: "DK" } }),
    makesOffer: catalog.machines.map((row) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Product", name: row.name, url: absoluteUrl(`/maskiner/${row.slug}`) },
      priceSpecification: { "@type": "UnitPriceSpecification", price: row.dailyPrice, priceCurrency: "DKK", unitCode: "DAY" },
    })),
  }
  const website = { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, inLanguage: "da-DK" }
  return <><JsonLd data={business} /><JsonLd data={website} /><HomePage machines={catalog.machines} zones={catalog.zones} today={catalog.today} settings={catalog.settings} /></>
}

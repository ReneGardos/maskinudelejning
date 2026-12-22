import Link from "next/link"
import { Brand } from "@/components/brand"
import { LegalLinks } from "@/components/legal-links"
import { company, companyReady } from "@/lib/company"

export function SiteFooter() {
  return (
    <footer className="s-footer" id="kontakt">
      <div className="container s-footer-grid">
        <div><Brand /><p>Maskiner til dine projekter. Til private og erhverv i Herning og Midtjylland.</p></div>
        <div><h2>Genveje</h2><Link href="/maskiner">Alle maskiner</Link><Link href="/booking">Ny booking</Link><Link href="/min-konto">Min konto</Link></div>
        <div><h2>Kontakt</h2><a href={`tel:${company.phone.replace(/\s/g, "")}`}>{company.phone}</a><a href={`mailto:${company.email}`}>{company.email}</a><span>{company.address}</span></div>
        <div><h2>Åbningstider</h2>{company.hours.map((line) => <span key={line}>{line}</span>)}</div>
      </div>
      <div className="container s-footer-bottom"><span>© {new Date().getFullYear()} {companyReady ? `${company.legalName} · CVR ${company.cvr}` : company.name}</span><LegalLinks /></div>
    </footer>
  )
}

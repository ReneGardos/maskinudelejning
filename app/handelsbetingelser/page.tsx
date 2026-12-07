import Link from "next/link"
import { company, companyReady } from "@/lib/company"

export const metadata = { title: "Handelsbetingelser", description: "Handelsbetingelser for leje af maskiner: booking, priser, depositum, levering, afbestilling og ansvar.", alternates: { canonical: "/handelsbetingelser" } }

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="brand">maskin<span>udlejning</span></Link>
      <h1>Handelsbetingelser</h1>
      <p className="muted">Gælder for udlejning fra {company.legalName}, CVR {company.cvr}, {company.address}.</p>
      {!companyReady && <div className="legal-note"><strong>Udkast:</strong> Firmaoplysningerne mangler stadig. Betingelserne gælder først, når de er udfyldt.</div>}

      <h2>1. Booking</h2>
      <p>En booking på sitet er en forespørgsel. Lejeaftalen er først indgået, når vi har bekræftet bookingen på e-mail eller i din konto. Vi kan afvise en booking, fx hvis maskinen ikke er tilgængelig.</p>
      <h2>2. Priser og betaling</h2>
      <p>Alle priser er i danske kroner ekskl. moms, medmindre andet er angivet. Der lægges 25 % moms til. Lejeperioden regnes i hele kalenderdage, begge datoer inkluderet. Prisen for tilbehør og eventuelt leveringsgebyr vises, før du sender bookingen.</p>
      <p>Betalingsmåde og betalingsfrist fremgår af din bookingbekræftelse. Vi kan bede om gyldig legitimation ved udlevering.</p>
      <h2>3. Depositum</h2>
      <p>Der kan kræves depositum for maskine og tilbehør. Depositum er ikke en del af lejeprisen og opkræves separat. Det tilbagebetales, når materiellet er afleveret i samme stand som ved udleveringen, minus eventuelle krav for skader eller manglende rengøring.</p>
      <h2>4. Levering og afhentning</h2>
      <p>Du kan hente materiellet hos os eller få det leveret mod gebyr efter vores leveringszoner. Leveringsadressen skal være tilgængelig for en lastbil eller trailer. Du skal være til stede ved levering og afhentning, eller aftale andet med os.</p>
      <h2>5. Afbestilling</h2>
      <p>Du kan afbestille en booking gratis i din konto til og med dagen før, lejeperioden starter. Afbestiller du senere, skal du kontakte os, og vi kan opkræve leje for første lejedag samt leveringsgebyret, hvis kørslen er sat i gang.</p>
      <h2>6. Brug og ansvar</h2>
      <p>Materiellet skal bruges forsvarligt, efter vejledningen og med de nødvendige værnemidler. Du hæfter for skader, tab og tyveri i lejeperioden, medmindre skaden skyldes almindelig slitage. Du må ikke fremleje materiellet eller låne det ud. Går en maskine i stykker, skal du stoppe med at bruge den og kontakte os med det samme.</p>
      <h2>7. Aflevering</h2>
      <p>Materiellet skal afleveres rengjort og senest sidste dag i lejeperioden. Ved for sen aflevering opkræves leje for de ekstra dage. Afleveres materiellet ikke rengjort, kan vi opkræve et rengøringsgebyr svarende til den tid, rengøringen tager.</p>
      <h2>8. Fortrydelsesret</h2>
      <p>Booker du som forbruger, har du 14 dages fortrydelsesret fra den dag, vi bekræfter bookingen. Du fortryder ved at afbestille i din konto eller skrive til {company.email}. Starter lejeperioden inden for de 14 dage, beder du samtidig om, at lejen går i gang, og du betaler da for de dage, materiellet har været til din rådighed, hvis du fortryder undervejs. Når lejeperioden er slut, er fortrydelsesretten bortfaldet. Erhvervskunder har ikke fortrydelsesret.</p>
      <h2>9. Reklamation og tvister</h2>
      <p>Fejl og mangler skal meldes til os hurtigst muligt, så vi kan bytte eller reparere materiellet. Aftalen er underlagt dansk ret. Kan vi ikke finde en løsning, kan forbrugere klage til Nævnenes Hus, Center for Klageløsning, eller via EU-Kommissionens klageportal.</p>
      <h2>Kontakt</h2>
      <p>{company.legalName} · {company.address} · {company.phone} · {company.email}</p>
    </main>
  )
}

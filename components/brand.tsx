import Link from "next/link"

/** Logoet: rund orange cirkel med S og ordmærket i to linjer. */
export function Brand() {
  return (
    <Link href="/" className="logo" aria-label="Succes Maskinudlejning, forside">
      <span className="logo-mark" aria-hidden>S</span>
      <span className="logo-text" aria-hidden><strong>succes</strong><span>maskinudlejning</span></span>
    </Link>
  )
}

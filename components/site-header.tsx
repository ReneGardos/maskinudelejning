"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu, Phone, UserRound, X } from "lucide-react"
import { Brand } from "@/components/brand"
import { company } from "@/lib/company"

const links = [
  { href: "/maskiner", label: "Maskiner" },
  { href: "/#projekter", label: "Find din maskine" },
  { href: "/#saadan", label: "Sådan fungerer det" },
  { href: "/#kontakt", label: "Kontakt" },
]

/** Fælles top på alle kundesider, så menuen er den samme overalt, også på mobil. */
export function SiteHeader({ cta = true }: { cta?: boolean }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const tel = `tel:${company.phone.replace(/\s/g, "")}`
  return (
    <>
      <header className="s-header">
        <div className="container">
          <Brand />
          <nav className="s-nav" aria-label="Hovedmenu">{links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</nav>
          <div className="s-actions">
            <a href={tel} className="s-phone"><Phone size={18} aria-hidden /><span>{company.phone}</span></a>
            <Link href="/min-konto" className="s-account"><UserRound size={18} aria-hidden /><span>Min konto</span></Link>
            {cta && <Link href="/booking" className="button button-orange s-cta">Ny booking</Link>}
            <button type="button" className="s-burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobilmenu" aria-label={open ? "Luk menu" : "Åbn menu"}>{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && (
          <nav className="s-mobile" id="mobilmenu" aria-label="Mobilmenu">
            {links.map((link) => <Link key={link.href} href={link.href} onClick={close}>{link.label}</Link>)}
            <Link href="/min-konto" onClick={close}>Min konto</Link>
            <Link href="/booking" onClick={close} className="button button-orange">Ny booking</Link>
            <p><a href={tel}>Ring {company.phone}</a><br />Man–fre 07:00–16:00, lørdag 08:00–12:00</p>
          </nav>
        )}
      </header>
    </>
  )
}

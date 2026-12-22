import { Brand } from "@/components/brand"
import Link from "next/link"
import { LogoutButton } from "@/components/logout-button"

const links = [
  { href: "/admin", label: "Bookinger" },
  { href: "/admin/kalender", label: "Kalender" },
  { href: "/admin/maskiner", label: "Maskiner" },
  { href: "/admin/kunder", label: "Kunder" },
  { href: "/admin/rabatkoder", label: "Rabatkoder" },
  { href: "/admin/zoner", label: "Leveringszoner" },
]

export function AdminHeader({ current }: { current: string }) {
  return (
    <header className="admin-header-wrap">
      <div className="admin-header">
        <Brand />
        <div className="admin-header-actions"><span className="admin-badge">Administration</span><Link href="/" className="text-link">Se siden</Link><LogoutButton /></div>
      </div>
      <nav className="admin-nav" aria-label="Administration">
        {links.map((link) => <Link key={link.href} href={link.href} className={link.href === current ? "active" : undefined} aria-current={link.href === current ? "page" : undefined}>{link.label}</Link>)}
      </nav>
    </header>
  )
}

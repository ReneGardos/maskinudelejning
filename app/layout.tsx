import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Archivo_Black, Inter } from 'next/font/google'
import { company } from '@/lib/company'
import { SITE_AREA, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'
import './ui.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const display = Archivo_Black({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' })

const description = `Lej pladevibrator, betonblander, brydehammer og flamingoskærer i ${SITE_AREA}. Se ledighed og pris med det samme, book online, og få leveret eller hent selv.`

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} i ${SITE_AREA} | Book online`, template: `%s | ${SITE_NAME}` },
  description,
  applicationName: SITE_NAME,
  keywords: ['succes maskinudlejning', 'maskinudlejning', 'lej maskiner', 'udlejning Herning', 'lej pladevibrator', 'lej betonblander', 'lej brydehammer', 'lej flamingoskærer', 'materieludlejning Midtjylland'],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'da_DK', siteName: SITE_NAME, title: `Maskinudlejning i ${SITE_AREA}`, description, url: '/', images: [{ url: '/og.png', width: 1200, height: 630, alt: SITE_NAME }] },
  twitter: { card: 'summary_large_image', title: `Maskinudlejning i ${SITE_AREA}`, description, images: ['/og.png'] },
  robots: company.testMode ? { index: false, follow: false } : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#ff7a1a', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="da" className={`${inter.variable} ${display.variable}`}><body>{company.testMode && <div className="test-banner" role="note">Testside: firmaoplysningerne er opdigtede, og bookinger er ikke bindende.</div>}{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}

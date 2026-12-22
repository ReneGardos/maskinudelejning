import { Brand } from "@/components/brand"
import { noIndex } from "@/lib/site"
import { ResetPasswordForm } from "@/components/password-forms"
export const metadata = { title: "Nulstil adgangskode", ...noIndex }

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token } = await searchParams; return <main className="auth-page"><div className="auth-card"><Brand /><p className="eyebrow">Kundeportal</p><h1>Vælg ny adgangskode</h1><ResetPasswordForm token={token ?? ""} /></div></main> }

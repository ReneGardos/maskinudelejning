"use client"

import { FormEvent, useState } from "react"
import { authClient } from "@/lib/auth-client"
import Link from "next/link"
import { useRouter } from "next/navigation"

/** Kun interne stier, så login-linket ikke kan sende brugeren videre til et andet site. */
function safeNext(value?: string) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/min-konto"
}

/** Sig, hvad der faktisk gik galt, så man ikke leder efter en fejl i sine egne oplysninger, når den er vores. */
function errorText(mode: "sign-in" | "sign-up", error: { status?: number; code?: string }) {
  if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "Der findes allerede en konto med den e-mail. Log ind i stedet."
  if (error.code === "PASSWORD_TOO_SHORT") return "Adgangskoden skal være på mindst 8 tegn."
  if (error.code === "INVALID_EMAIL") return "E-mailadressen er ikke gyldig."
  if (error.status === 429) return "Du har prøvet for mange gange. Vent et øjeblik, og prøv igen."
  if (mode === "sign-in" && error.status === 401) return "E-mail eller adgangskode er forkert."
  return mode === "sign-up" ? "Kontoen kunne ikke oprettes. Fejlen er hos os, ikke i dine oplysninger." : "Vi kunne ikke logge dig ind. Fejlen er hos os. Prøv igen om lidt."
}

export function AuthForm({ mode, next }: { mode: "sign-in" | "sign-up"; next?: string }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("")
    const form = new FormData(event.currentTarget)
    const result = mode === "sign-up" ? await authClient.signUp.email({ name: String(form.get("name")), email: String(form.get("email")), password: String(form.get("password")) }) : await authClient.signIn.email({ email: String(form.get("email")), password: String(form.get("password")) })
    setPending(false)
    if (result.error) setError(errorText(mode, result.error))
    else { router.push(safeNext(next)); router.refresh() }
  }
  return <form className="auth-form" onSubmit={submit}>{mode === "sign-up" && <label>Navn<input name="name" required autoComplete="name" /></label>}<label>E-mail<input name="email" type="email" required autoComplete="email" /></label><label>Adgangskode<input name="password" type="password" minLength={8} required autoComplete={mode === "sign-up" ? "new-password" : "current-password"} /></label>{mode === "sign-in" && <p className="auth-switch"><Link href="/glemt-adgangskode">Glemt adgangskode?</Link></p>}{mode === "sign-up" && <p className="muted">Ved at oprette en konto accepterer du vores <Link href="/privatlivspolitik">privatlivspolitik</Link> og <Link href="/handelsbetingelser">handelsbetingelser</Link>.</p>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-dark" disabled={pending}>{pending ? "Arbejder…" : mode === "sign-up" ? "Opret konto" : "Log ind"}</button></form>
}

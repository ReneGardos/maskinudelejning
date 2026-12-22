"use client"

import { type FormEvent, useState } from "react"
import { Copy, Plus, X } from "lucide-react"
import { saveAccessory, saveMachine } from "@/app/actions/admin"
import { ImageField } from "@/components/image-field"
import { useSave } from "@/components/use-save"
import { formatKr, withVat } from "@/lib/pricing"

export type AccessoryRow = { id: string; name: string; description: string | null; dailyPrice: number; deposit: number; active: boolean }
export type MachineRow = {
  id: string; slug: string; name: string; category: string; description: string; dailyPrice: number; deposit: number
  image: string; manufacturer: string; model: string | null; specifications: Record<string, string>; active: boolean; deliveryAvailable: boolean
  accessories: AccessoryRow[]
}

const specsToText = (specs: Record<string, string>) => Object.entries(specs).map(([key, value]) => `${key}: ${value}`).join("\n")
const slugify = (value: string) => value.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

function AccessoryForm({ machineId, accessory, onDone }: { machineId: string; accessory?: AccessoryRow; onDone?: () => void }) {
  const [name, setName] = useState(accessory?.name ?? "")
  const [description, setDescription] = useState(accessory?.description ?? "")
  const [dailyPrice, setDailyPrice] = useState(String(accessory?.dailyPrice ?? 0))
  const [deposit, setDeposit] = useState(String(accessory?.deposit ?? 0))
  const [active, setActive] = useState(accessory?.active ?? true)
  const { pending, error, saved, run } = useSave(saveAccessory, () => {
    if (!accessory) { setName(""); setDescription(""); setDailyPrice("0"); setDeposit("0"); setActive(true) }
    onDone?.()
  })
  return (
    <form className="admin-form admin-form-inline" onSubmit={(event) => { event.preventDefault(); void run({ id: accessory?.id, machineId, name, description, dailyPrice, deposit, active }) }}>
      <label>Navn<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
      <label>Beskrivelse<input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} /></label>
      <div className="form-row">
        <label>Pris pr. dag (kr.)<input type="number" min={0} value={dailyPrice} onChange={(e) => setDailyPrice(e.target.value)} required /></label>
        <label>Depositum (kr.)<input type="number" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} required /></label>
      </div>
      <label className="check-row"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Aktiv</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="button button-dark" disabled={pending}>{pending ? "Gemmer…" : accessory ? "Gem tilbehør" : "Tilføj tilbehør"}</button>{saved && <span className="muted">Gemt</span>}</div>
    </form>
  )
}

type Spec = { id: number; key: string; value: string }
let specId = 0
const toSpecs = (specs: Record<string, string>): Spec[] => Object.entries(specs).map(([key, value]) => ({ id: ++specId, key, value }))

/** `machine` = ret en maskine. `copy` = ny maskine med en andens oplysninger som udgangspunkt. */
function MachineForm({ machine, copy, categories, onDone }: { machine?: MachineRow; copy?: MachineRow; categories: string[]; onDone: () => void }) {
  const source = machine ?? copy
  const [name, setName] = useState(machine?.name ?? (copy ? `${copy.name} (kopi)` : ""))
  const [slug, setSlug] = useState(machine?.slug ?? (copy ? slugify(`${copy.name} kopi`) : ""))
  const [slugTouched, setSlugTouched] = useState(false)
  const [category, setCategory] = useState(source?.category ?? "")
  const [description, setDescription] = useState(source?.description ?? "")
  const [dailyPrice, setDailyPrice] = useState(String(source?.dailyPrice ?? ""))
  const [deposit, setDeposit] = useState(String(source?.deposit ?? 0))
  const [image, setImage] = useState(source?.image ?? "")
  const [manufacturer, setManufacturer] = useState(source?.manufacturer ?? "")
  const [model, setModel] = useState(source?.model ?? "")
  const [specs, setSpecs] = useState<Spec[]>(() => source ? toSpecs(source.specifications) : ["Vægt", "Strøm"].map((key) => ({ id: ++specId, key, value: "" })))
  const [active, setActive] = useState(source?.active ?? true)
  const [deliveryAvailable, setDeliveryAvailable] = useState(source?.deliveryAvailable ?? true)
  const [localError, setLocalError] = useState("")
  const { pending, error, run } = useSave(saveMachine, onDone)

  const price = Number(dailyPrice)
  const setSpec = (id: number, change: Partial<Spec>) => setSpecs((current) => current.map((item) => item.id === id ? { ...item, ...change } : item))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!image) { setLocalError("Vælg et billede af maskinen."); return }
    setLocalError("")
    // Tomme linjer springes over, så man ikke skal slette dem.
    const specifications = specs.filter((item) => item.key.trim() && item.value.trim()).map((item) => `${item.key.trim().replace(/:/g, "")}: ${item.value.trim()}`).join("\n")
    void run({ id: machine?.id, slug, name, category, description, dailyPrice, deposit, image, manufacturer, model, specifications, active, deliveryAvailable })
  }

  return (
    <form className="admin-form machine-form" onSubmit={submit}>
      <ImageField value={image} onChange={(path) => { setImage(path); setLocalError("") }} />
      <div className="machine-form-fields">
        <label>Navn<input value={name} onChange={(e) => { setName(e.target.value); if (!machine && !slugTouched) setSlug(slugify(e.target.value)) }} required minLength={2} maxLength={100} placeholder="Fx Pladevibrator 90 kg" /></label>
        <div className="form-row">
          <label>Kategori<input value={category} onChange={(e) => setCategory(e.target.value)} required minLength={2} maxLength={60} list="kategorier" placeholder="Vælg eller skriv ny" /></label>
          <label>Pris pr. dag, ekskl. moms<input type="number" inputMode="numeric" min={1} value={dailyPrice} onChange={(e) => setDailyPrice(e.target.value)} required />{price > 0 && <small className="muted">Kunden ser {formatKr(withVat(price))} inkl. moms</small>}</label>
        </div>
        <datalist id="kategorier">{categories.map((item) => <option key={item} value={item} />)}</datalist>
        <label>Beskrivelse<textarea value={description} onChange={(e) => setDescription(e.target.value)} required minLength={5} rows={3} maxLength={1000} placeholder="Hvad bruges maskinen til?" /></label>
        <fieldset className="spec-rows">
          <legend>Fakta om maskinen</legend>
          {specs.map((item) => (
            <div key={item.id}>
              <input value={item.key} onChange={(e) => setSpec(item.id, { key: e.target.value })} maxLength={40} placeholder="Fx Vægt" aria-label="Navn på fakta" />
              <input value={item.value} onChange={(e) => setSpec(item.id, { value: e.target.value })} maxLength={100} placeholder="Fx 90 kg" aria-label={`Værdi for ${item.key || "fakta"}`} />
              <button type="button" className="icon-button" onClick={() => setSpecs((current) => current.filter((other) => other.id !== item.id))} aria-label={`Fjern ${item.key || "linjen"}`}><X size={18} /></button>
            </div>
          ))}
          {specs.length < 20 && <button type="button" className="text-link" onClick={() => setSpecs((current) => [...current, { id: ++specId, key: "", value: "" }])}><Plus size={16} aria-hidden /> Tilføj linje</button>}
        </fieldset>
        <div className="form-row">
          <label className="check-row"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Vis på siden</label>
          <label className="check-row"><input type="checkbox" checked={deliveryAvailable} onChange={(e) => setDeliveryAvailable(e.target.checked)} /> Kan leveres</label>
        </div>
        <details className="more-fields">
          <summary>Flere felter</summary>
          <div className="form-row">
            <label>Depositum (kr.)<input type="number" inputMode="numeric" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} /></label>
            <label>Producent<input value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} maxLength={100} /></label>
            <label>Model<input value={model} onChange={(e) => setModel(e.target.value)} maxLength={100} /></label>
          </div>
          <label>Sidens adresse: /maskiner/{slug}<input value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true) }} disabled={Boolean(machine)} /></label>
        </details>
        {(localError || error) && <p className="form-error" role="alert">{localError || error}</p>}
        <div className="form-actions"><button className="button button-dark" disabled={pending}>{pending ? "Gemmer…" : machine ? "Gem ændringer" : "Opret maskine"}</button><button type="button" className="text-link" onClick={onDone}>Fortryd</button></div>
      </div>
    </form>
  )
}

/** Vis eller skjul maskinen direkte fra listen. */
function VisibleSwitch({ machine }: { machine: MachineRow }) {
  const { pending, error, run } = useSave(saveMachine)
  return (
    <span className="switch-wrap">
      <button type="button" role="switch" aria-checked={machine.active} aria-label={`Vis ${machine.name} på siden`} className="switch" disabled={pending} onClick={() => void run({ ...machine, specifications: specsToText(machine.specifications), active: !machine.active })}><i /></button>
      <small>{machine.active ? "Vises" : "Skjult"}</small>
      {error && <small className="form-error" role="alert">{error}</small>}
    </span>
  )
}

export function AdminMachines({ machines }: { machines: MachineRow[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState<{ copy?: MachineRow } | null>(null)
  const [editingAccessory, setEditingAccessory] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const categories = Array.from(new Set(machines.map((item) => item.category))).sort((a, b) => a.localeCompare(b, "da"))
  const needle = query.trim().toLowerCase()
  const visible = machines.filter((item) => !needle || `${item.name} ${item.category}`.toLowerCase().includes(needle))

  function copyMachine(machine: MachineRow) { setEditing(null); setAdding({ copy: machine }); window.scrollTo({ top: 0, behavior: "smooth" }) }

  return (
    <div className="admin-list">
      <div className="admin-toolbar">
        <button type="button" className="button button-dark" onClick={() => setAdding(adding ? null : {})}>{adding ? "Luk" : <><Plus size={18} aria-hidden /> Ny maskine</>}</button>
        {machines.length > 5 && <input className="admin-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Søg i maskiner" aria-label="Søg i maskiner" />}
      </div>
      {adding && <article className="admin-card"><h2>Ny maskine</h2><MachineForm key={adding.copy?.id ?? "ny"} copy={adding.copy} categories={categories} onDone={() => setAdding(null)} /></article>}
      {machines.length === 0 && !adding && <div className="empty-state"><h2>Ingen maskiner endnu</h2><p className="muted">Tryk på Ny maskine, og start med et billede.</p></div>}
      {visible.map((machine) => (
        <article className="admin-card" key={machine.id}>
          <div className="machine-row">
            <img src={machine.image} alt="" loading="lazy" />
            <div><strong>{machine.name}</strong><small>{machine.category} · {formatKr(machine.dailyPrice)} pr. dag ekskl. moms{machine.accessories.length ? ` · ${machine.accessories.length} tilbehør` : ""}</small></div>
            <VisibleSwitch machine={machine} />
            <div className="machine-row-actions">
              <button type="button" className="button button-light button-small" onClick={() => setEditing(editing === machine.id ? null : machine.id)} aria-expanded={editing === machine.id}>{editing === machine.id ? "Luk" : "Rediger"}</button>
              <button type="button" className="icon-button" onClick={() => copyMachine(machine)} aria-label={`Kopiér ${machine.name}`} title="Kopiér"><Copy size={18} /></button>
            </div>
          </div>
          {editing === machine.id && (
            <>
              <MachineForm machine={machine} categories={categories} onDone={() => setEditing(null)} />
              <h3>Tilbehør</h3>
              {machine.accessories.length === 0 && <p className="muted">Intet tilbehør endnu.</p>}
              {machine.accessories.map((item) => (
                <div className="accessory-row" key={item.id}>
                  <div><strong>{item.name}</strong>{!item.active && <span className="status status-cancelled"> Skjult</span>}<small>{formatKr(item.dailyPrice)} pr. dag · depositum {formatKr(item.deposit)}</small></div>
                  <button type="button" className="text-link" onClick={() => setEditingAccessory(editingAccessory === item.id ? null : item.id)}>{editingAccessory === item.id ? "Luk" : "Rediger"}</button>
                  {editingAccessory === item.id && <AccessoryForm machineId={machine.id} accessory={item} onDone={() => setEditingAccessory(null)} />}
                </div>
              ))}
              <details className="accessory-new"><summary>Tilføj tilbehør</summary><AccessoryForm machineId={machine.id} /></details>
            </>
          )}
        </article>
      ))}
    </div>
  )
}

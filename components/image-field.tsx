"use client"

import { useRef, useState } from "react"
import { ImagePlus } from "lucide-react"
import { uploadMachineImage } from "@/app/actions/admin"

const MAX_SIDE = 1400
const MAX_BYTES = 850 * 1024

/** Skalerer billedet ned i browseren, så et telefonfoto på 5 MB bliver til ca. 200 KB. */
async function toSmallJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("canvas")
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.65, 0.45]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
      if (blob && blob.size <= MAX_BYTES) return blob
    }
    throw new Error("size")
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function ImageField({ value, onChange }: { value: string; onChange: (path: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [over, setOver] = useState(false)

  async function upload(file: File | undefined) {
    if (!file) return
    setPending(true); setError("")
    try {
      const form = new FormData()
      form.append("file", await toSmallJpeg(file), "maskine.jpg")
      const result = await uploadMachineImage(form)
      if (result.ok) onChange(result.path)
      else setError(result.error)
    } catch {
      setError("Billedet kunne ikke læses. Prøv et JPG- eller PNG-billede.")
    } finally {
      setPending(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <div className="image-field">
      <button type="button" className={`image-drop${over ? " over" : ""}`} disabled={pending} onClick={() => input.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(event) => { event.preventDefault(); setOver(false); void upload(event.dataTransfer.files[0]) }}>
        {value && <img src={value} alt="Valgt billede af maskinen" />}
        <span><ImagePlus size={20} aria-hidden /> {pending ? "Uploader…" : value ? "Skift billede" : "Tag eller vælg et billede"}</span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => void upload(event.target.files?.[0])} />
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

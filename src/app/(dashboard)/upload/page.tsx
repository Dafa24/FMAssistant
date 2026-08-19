"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Upload, ImageIcon, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

type ScreenshotType = "tactic" | "player" | "squad"

const types: { value: ScreenshotType; label: string; desc: string }[] = [
  { value: "squad", label: "Squad List", desc: "Screenshot daftar semua pemain" },
  { value: "tactic", label: "Taktik", desc: "Screenshot halaman taktik & formasi" },
  { value: "player", label: "Pemain", desc: "Screenshot profil satu pemain" },
]

type Status = "idle" | "uploading" | "success" | "error"

export default function UploadPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [type, setType] = useState<ScreenshotType>("squad")
  const [status, setStatus] = useState<Status>("idle")
  const [message, setMessage] = useState("")
  const [dragOver, setDragOver] = useState(false)

  function handleFile(f: File) {
    if (!f.type.startsWith("image/")) {
      setMessage("File harus berupa gambar (PNG, JPG, WebP)")
      setStatus("error")
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setStatus("idle")
    setMessage("")
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  async function handleUpload() {
    if (!file) return
    setStatus("uploading")
    setMessage("")

    const formData = new FormData()
    formData.append("file", file)
    formData.append("type", type)

    try {
      const res = await fetch("/api/analyze", { method: "POST", body: formData })
      const json = await res.json()

      if (!res.ok) {
        setStatus("error")
        setMessage(json.error ?? "Gagal menganalisis gambar")
        return
      }

      setStatus("success")
      setMessage("Berhasil! Data berhasil di-extract dari screenshot.")

      // Redirect ke halaman analisis yang relevan
      setTimeout(() => {
        if (type === "tactic") router.push("/tactics")
        else if (type === "player") router.push("/players")
        else router.push("/squad")
      }, 1500)
    } catch {
      setStatus("error")
      setMessage("Terjadi kesalahan jaringan. Coba lagi.")
    }
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-white text-xl font-semibold mb-1">Upload Screenshot</h1>
        <p className="text-zinc-500 text-sm">Extract data dari screenshot Football Manager secara otomatis menggunakan AI</p>
      </div>

      {/* Type selector */}
      <div className="mb-5">
        <p className="text-zinc-400 text-xs font-medium mb-2">Tipe Screenshot</p>
        <div className="grid grid-cols-3 gap-2">
          {types.map((t) => (
            <button
              key={t.value}
              onClick={() => setType(t.value)}
              className={`p-3 rounded-lg border text-left transition-colors ${
                type === t.value
                  ? "border-emerald-500/50 bg-emerald-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <p className={`text-sm font-medium mb-0.5 ${type === t.value ? "text-emerald-400" : "text-zinc-300"}`}>
                {t.label}
              </p>
              <p className="text-zinc-500 text-xs">{t.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        className={`border-2 border-dashed rounded-xl transition-colors mb-4 ${
          dragOver
            ? "border-emerald-500/60 bg-emerald-500/5"
            : preview
            ? "border-zinc-700 bg-zinc-900/30"
            : "border-zinc-800 bg-zinc-900/20 hover:border-zinc-700"
        }`}
      >
        {preview ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Preview"
              className="w-full rounded-xl object-contain max-h-72"
            />
            <button
              onClick={() => { setFile(null); setPreview(null); setStatus("idle") }}
              className="absolute top-2 right-2 bg-zinc-900/80 text-zinc-400 hover:text-white text-xs px-2 py-1 rounded"
            >
              Ganti
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-3 py-12 cursor-pointer">
            <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center">
              <ImageIcon size={18} className="text-zinc-500" />
            </div>
            <div className="text-center">
              <p className="text-zinc-300 text-sm font-medium">Drop screenshot di sini</p>
              <p className="text-zinc-600 text-xs mt-0.5">atau klik untuk pilih file</p>
            </div>
            <p className="text-zinc-700 text-xs">PNG, JPG, WebP</p>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
            />
          </label>
        )}
      </div>

      {/* Status message */}
      {message && (
        <div className={`flex items-start gap-2 px-3 py-2.5 rounded-lg mb-4 text-xs ${
          status === "error"
            ? "bg-red-500/10 border border-red-500/20 text-red-400"
            : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
        }`}>
          {status === "error" ? <AlertCircle size={14} className="flex-shrink-0 mt-0.5" /> : <CheckCircle2 size={14} className="flex-shrink-0 mt-0.5" />}
          {message}
        </div>
      )}

      {/* Upload button */}
      <Button
        onClick={handleUpload}
        disabled={!file || status === "uploading" || status === "success"}
        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white h-9 text-sm font-medium disabled:opacity-50 transition-colors"
      >
        {status === "uploading" ? (
          <span className="flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" />
            Menganalisis dengan AI...
          </span>
        ) : status === "success" ? (
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            Selesai! Mengarahkan...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Upload size={14} />
            Analisis Screenshot
          </span>
        )}
      </Button>

      {/* Tips */}
      <div className="mt-6 bg-zinc-900/40 border border-zinc-800/60 rounded-lg p-4">
        <p className="text-zinc-400 text-xs font-medium mb-2">Tips untuk hasil terbaik</p>
        <ul className="text-zinc-600 text-xs space-y-1">
          <li>• Screenshot dalam resolusi penuh, tidak di-crop</li>
          <li>• Pastikan teks atribut/nama pemain terbaca jelas</li>
          <li>• Untuk squad: screenshot halaman Squad Overview FM</li>
          <li>• Untuk taktik: screenshot halaman Tactics di FM</li>
        </ul>
      </div>
    </div>
  )
}

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Upload } from "lucide-react"

const FORMATION_POSITIONS: Record<string, { x: number; y: number; label: string }[]> = {
  "4-3-3": [
    { x: 50, y: 88, label: "GK" },
    { x: 15, y: 70, label: "LB" }, { x: 35, y: 72, label: "CB" }, { x: 65, y: 72, label: "CB" }, { x: 85, y: 70, label: "RB" },
    { x: 25, y: 50, label: "CM" }, { x: 50, y: 48, label: "CM" }, { x: 75, y: 50, label: "CM" },
    { x: 20, y: 25, label: "LW" }, { x: 50, y: 20, label: "ST" }, { x: 80, y: 25, label: "RW" },
  ],
  "4-4-2": [
    { x: 50, y: 88, label: "GK" },
    { x: 15, y: 70, label: "LB" }, { x: 35, y: 72, label: "CB" }, { x: 65, y: 72, label: "CB" }, { x: 85, y: 70, label: "RB" },
    { x: 15, y: 50, label: "LM" }, { x: 35, y: 50, label: "CM" }, { x: 65, y: 50, label: "CM" }, { x: 85, y: 50, label: "RM" },
    { x: 35, y: 22, label: "ST" }, { x: 65, y: 22, label: "ST" },
  ],
  "4-2-3-1": [
    { x: 50, y: 88, label: "GK" },
    { x: 15, y: 70, label: "LB" }, { x: 35, y: 72, label: "CB" }, { x: 65, y: 72, label: "CB" }, { x: 85, y: 70, label: "RB" },
    { x: 35, y: 55, label: "DM" }, { x: 65, y: 55, label: "DM" },
    { x: 18, y: 35, label: "AM" }, { x: 50, y: 33, label: "AM" }, { x: 82, y: 35, label: "AM" },
    { x: 50, y: 15, label: "ST" },
  ],
  "3-5-2": [
    { x: 50, y: 88, label: "GK" },
    { x: 25, y: 72, label: "CB" }, { x: 50, y: 74, label: "CB" }, { x: 75, y: 72, label: "CB" },
    { x: 10, y: 50, label: "WB" }, { x: 30, y: 52, label: "CM" }, { x: 50, y: 50, label: "CM" }, { x: 70, y: 52, label: "CM" }, { x: 90, y: 50, label: "WB" },
    { x: 35, y: 22, label: "ST" }, { x: 65, y: 22, label: "ST" },
  ],
  "5-3-2": [
    { x: 50, y: 88, label: "GK" },
    { x: 10, y: 68, label: "WB" }, { x: 27, y: 72, label: "CB" }, { x: 50, y: 74, label: "CB" }, { x: 73, y: 72, label: "CB" }, { x: 90, y: 68, label: "WB" },
    { x: 25, y: 48, label: "CM" }, { x: 50, y: 46, label: "CM" }, { x: 75, y: 48, label: "CM" },
    { x: 35, y: 22, label: "ST" }, { x: 65, y: 22, label: "ST" },
  ],
}

function getPositions(formation: string) {
  if (FORMATION_POSITIONS[formation]) return FORMATION_POSITIONS[formation]
  // Fallback: 4-3-3
  return FORMATION_POSITIONS["4-3-3"]
}

export default async function TacticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: squads } = await supabase
    .from("squads")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const squad = squads?.[0] ?? null

  if (!squad) {
    return (
      <div className="p-6">
        <h1 className="text-white text-xl font-semibold mb-1">Analisis Taktik</h1>
        <p className="text-zinc-500 text-sm mb-8">Visualisasi formasi dan instruksi tim</p>
        <div className="border border-zinc-800 rounded-xl p-12 text-center">
          <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Upload size={16} className="text-zinc-500" />
          </div>
          <p className="text-zinc-400 text-sm font-medium mb-1">Belum ada data taktik</p>
          <p className="text-zinc-600 text-xs mb-4">Upload screenshot taktik dari FM untuk mulai analisis</p>
          <Link href="/upload" className="text-emerald-500 hover:text-emerald-400 text-sm transition-colors">
            Upload Screenshot →
          </Link>
        </div>
      </div>
    )
  }

  const formation = squad.formation ?? "4-3-3"
  const positions = getPositions(formation)
  const instructions = squad.team_instructions as Record<string, string[]> | null

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-white text-xl font-semibold mb-1">Analisis Taktik</h1>
        <p className="text-zinc-500 text-sm">{squad.name}</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Formasi lapangan */}
        <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-white font-medium text-sm">{formation}</p>
            <div className="flex gap-2">
              {squad.mentality && (
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                  {squad.mentality}
                </span>
              )}
              {squad.tactic_style && (
                <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                  {squad.tactic_style}
                </span>
              )}
            </div>
          </div>

          {/* Pitch SVG */}
          <div className="relative bg-emerald-950/30 border border-emerald-900/40 rounded-lg overflow-hidden" style={{ aspectRatio: "2/3" }}>
            <svg viewBox="0 0 100 150" className="w-full h-full" style={{ position: "absolute", inset: 0 }}>
              {/* Pitch lines */}
              <rect x="5" y="5" width="90" height="140" fill="none" stroke="#064e3b" strokeWidth="0.8" />
              <line x1="5" y1="75" x2="95" y2="75" stroke="#064e3b" strokeWidth="0.5" />
              <circle cx="50" cy="75" r="12" fill="none" stroke="#064e3b" strokeWidth="0.5" />
              <rect x="22" y="5" width="56" height="20" fill="none" stroke="#064e3b" strokeWidth="0.5" />
              <rect x="32" y="5" width="36" height="10" fill="none" stroke="#064e3b" strokeWidth="0.5" />
              <rect x="22" y="125" width="56" height="20" fill="none" stroke="#064e3b" strokeWidth="0.5" />
              <rect x="32" y="135" width="36" height="10" fill="none" stroke="#064e3b" strokeWidth="0.5" />
              {/* Positions */}
              {positions.map((pos, i) => (
                <g key={i}>
                  <circle cx={pos.x} cy={pos.y * 1.5} r="5" fill="#10b981" fillOpacity="0.9" />
                  <text x={pos.x} y={pos.y * 1.5 + 0.5} textAnchor="middle" dominantBaseline="middle" fontSize="3.5" fill="white" fontWeight="600">
                    {pos.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Instruksi tim */}
        <div className="space-y-4">
          {instructions && Object.entries(instructions).map(([key, values]) => {
            const label = key === "in_possession" ? "Saat Penguasaan Bola" :
              key === "out_of_possession" ? "Saat Kehilangan Bola" :
              key === "in_transition" ? "Transisi" : key
            return (
              <div key={key} className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-4">
                <p className="text-zinc-400 text-xs font-medium mb-2">{label}</p>
                <div className="space-y-1">
                  {(values ?? []).map((v: string, i: number) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-1 h-1 rounded-full bg-emerald-500 flex-shrink-0" />
                      <span className="text-zinc-300 text-xs">{v}</span>
                    </div>
                  ))}
                  {(!values || values.length === 0) && (
                    <p className="text-zinc-600 text-xs">Tidak ada instruksi</p>
                  )}
                </div>
              </div>
            )
          })}
          {!instructions && (
            <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-4">
              <p className="text-zinc-600 text-xs">Upload screenshot taktik untuk melihat instruksi tim detail</p>
            </div>
          )}

          <Link
            href="/chat"
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 text-emerald-400 text-sm rounded-xl transition-colors"
          >
            Tanya AI tentang taktik ini →
          </Link>
        </div>
      </div>
    </div>
  )
}

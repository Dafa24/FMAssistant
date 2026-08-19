import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Upload } from "lucide-react"

const POS_GROUPS: Record<string, string[]> = {
  GK: ["GK"],
  DEF: ["CB", "LB", "RB", "WB", "LWB", "RWB", "SW"],
  MID: ["CM", "DM", "AM", "LM", "RM", "CAM", "CDM"],
  ATT: ["ST", "CF", "LW", "RW", "SS", "IF"],
}

function groupPlayers(players: Array<{ position?: string; rating?: number; name: string; age?: number; [key: string]: unknown }>) {
  const result: Record<string, typeof players> = { GK: [], DEF: [], MID: [], ATT: [] }
  for (const p of players) {
    const pos = (p.position ?? "").toUpperCase()
    let placed = false
    for (const [group, positions] of Object.entries(POS_GROUPS)) {
      if (positions.some((pp) => pos.includes(pp))) {
        result[group].push(p)
        placed = true
        break
      }
    }
    if (!placed) result["MID"].push(p)
  }
  return result
}

function avgRating(players: Array<{ rating?: number }>) {
  const rated = players.filter((p) => p.rating)
  if (!rated.length) return null
  return (rated.reduce((s, p) => s + (p.rating ?? 0), 0) / rated.length).toFixed(1)
}

const GROUP_COLOR: Record<string, string> = {
  GK: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  DEF: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  MID: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  ATT: "text-rose-400 bg-rose-500/10 border-rose-500/20",
}

export default async function SquadPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: squads } = await supabase
    .from("squads")
    .select("*, players(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const squad = squads?.[0] ?? null
  const players = (squad?.players ?? []) as Array<{ name: string; position?: string; rating?: number; age?: number; nationality?: string; [key: string]: unknown }>

  if (!squad || players.length === 0) {
    return (
      <div className="p-6">
        <h1 className="text-white text-xl font-semibold mb-1">Overview Squad</h1>
        <p className="text-zinc-500 text-sm mb-8">Kekuatan dan kelemahan squad kamu</p>
        <div className="border border-zinc-800 rounded-xl p-12 text-center">
          <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Upload size={16} className="text-zinc-500" />
          </div>
          <p className="text-zinc-400 text-sm font-medium mb-1">Belum ada data squad</p>
          <p className="text-zinc-600 text-xs mb-4">Upload screenshot squad list dari FM</p>
          <Link href="/upload" className="text-emerald-500 hover:text-emerald-400 text-sm transition-colors">
            Upload Screenshot →
          </Link>
        </div>
      </div>
    )
  }

  const grouped = groupPlayers(players)

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-white text-xl font-semibold mb-1">Overview Squad</h1>
          <p className="text-zinc-500 text-sm">
            {squad.name} · {squad.formation ?? "Formasi belum diset"} · {players.length} pemain
          </p>
        </div>
        <Link href="/chat" className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 px-3 py-1.5 rounded-lg transition-colors">
          Tanya AI →
        </Link>
      </div>

      {/* Rating per lini */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {Object.entries(grouped).map(([group, ps]) => {
          const avg = avgRating(ps)
          const rating = avg ? parseFloat(avg) : null
          const color = rating ? (rating >= 14 ? "text-emerald-400" : rating >= 11 ? "text-amber-400" : "text-red-400") : "text-zinc-600"
          return (
            <div key={group} className={`border rounded-xl p-4 text-center ${GROUP_COLOR[group]}`}>
              <p className="text-xs font-medium mb-1">{group}</p>
              <p className={`text-2xl font-bold ${color}`}>{avg ?? "—"}</p>
              <p className="text-xs opacity-60 mt-0.5">{ps.length} pemain</p>
            </div>
          )
        })}
      </div>

      {/* Daftar pemain per lini */}
      <div className="space-y-4">
        {Object.entries(grouped).map(([group, ps]) => {
          if (!ps.length) return null
          return (
            <div key={group} className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl overflow-hidden">
              <div className={`px-4 py-2.5 border-b border-zinc-800/60 flex items-center justify-between`}>
                <span className={`text-xs font-medium ${GROUP_COLOR[group].split(" ")[0]}`}>{group}</span>
                <span className="text-zinc-600 text-xs">{ps.length} pemain</span>
              </div>
              <div className="divide-y divide-zinc-800/40">
                {ps.map((p, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <span className="text-white text-sm">{p.name}</span>
                      {p.position && <span className="text-zinc-500 text-xs ml-2">{p.position}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      {p.age && <span className="text-zinc-600 text-xs">{p.age}y</span>}
                      {p.rating ? (
                        <span className={`text-sm font-semibold ${
                          p.rating >= 15 ? "text-emerald-400" : p.rating >= 12 ? "text-amber-400" : "text-zinc-400"
                        }`}>{p.rating}</span>
                      ) : (
                        <span className="text-zinc-700 text-sm">—</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Upload } from "lucide-react"

function AttributeBar({ value, max = 20 }: { value: number; max?: number }) {
  const pct = Math.min((value / max) * 100, 100)
  const color = value >= 15 ? "bg-emerald-500" : value >= 10 ? "bg-amber-500" : "bg-red-500/70"
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-zinc-800 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-zinc-400 w-5 text-right">{value}</span>
    </div>
  )
}

const ATTR_GROUPS = {
  Technical: ["finishing", "passing", "dribbling", "crossing", "technique", "first_touch", "heading", "long_shots", "tackling"],
  Mental: ["decisions", "vision", "composure", "anticipation", "concentration", "off_the_ball", "teamwork", "work_rate"],
  Physical: ["pace", "acceleration", "stamina", "strength", "agility", "balance", "jumping_reach"],
}

export default async function PlayersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: squads } = await supabase
    .from("squads")
    .select("id, name")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const squadId = squads?.[0]?.id ?? null

  const { data: players } = squadId
    ? await supabase.from("players").select("*").eq("squad_id", squadId).order("rating", { ascending: false })
    : { data: [] }

  if (!players || players.length === 0) {
    return (
      <div className="p-6">
        <h1 className="text-white text-xl font-semibold mb-1">Analisis Pemain</h1>
        <p className="text-zinc-500 text-sm mb-8">Atribut dan rating tiap pemain squad kamu</p>
        <div className="border border-zinc-800 rounded-xl p-12 text-center">
          <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Upload size={16} className="text-zinc-500" />
          </div>
          <p className="text-zinc-400 text-sm font-medium mb-1">Belum ada data pemain</p>
          <p className="text-zinc-600 text-xs mb-4">Upload screenshot squad atau pemain dari FM</p>
          <Link href="/upload" className="text-emerald-500 hover:text-emerald-400 text-sm transition-colors">
            Upload Screenshot →
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-white text-xl font-semibold mb-1">Analisis Pemain</h1>
          <p className="text-zinc-500 text-sm">{squads?.[0]?.name} · {players.length} pemain</p>
        </div>
        <Link href="/upload" className="text-xs text-emerald-500 hover:text-emerald-400 transition-colors">
          + Upload Pemain
        </Link>
      </div>

      <div className="space-y-3">
        {players.map((player) => {
          const attrs = player.attributes as Record<string, Record<string, number>> | null
          return (
            <div key={player.id} className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-white font-semibold">{player.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-zinc-500 text-xs">{player.position}</span>
                    {player.age && <span className="text-zinc-600 text-xs">· {player.age} tahun</span>}
                    {player.nationality && <span className="text-zinc-600 text-xs">· {player.nationality}</span>}
                  </div>
                </div>
                <div className="text-right">
                  {player.rating && (
                    <span className="text-emerald-400 text-lg font-bold">{player.rating}</span>
                  )}
                  {player.value && <p className="text-zinc-500 text-xs">{player.value}</p>}
                </div>
              </div>

              {attrs && Object.keys(attrs).length > 0 && (
                <div className="grid grid-cols-3 gap-4">
                  {Object.entries(ATTR_GROUPS).map(([group, keys]) => {
                    const groupKey = group.toLowerCase() as keyof typeof attrs
                    const groupData = attrs[groupKey]
                    if (!groupData) return null
                    return (
                      <div key={group}>
                        <p className="text-zinc-500 text-xs font-medium mb-2">{group}</p>
                        <div className="space-y-1.5">
                          {keys.map((k) => {
                            const val = groupData[k]
                            if (val === undefined) return null
                            return (
                              <div key={k}>
                                <div className="flex justify-between mb-0.5">
                                  <span className="text-zinc-600 text-xs capitalize">{k.replace(/_/g, " ")}</span>
                                </div>
                                <AttributeBar value={val} />
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {(!attrs || Object.keys(attrs).length === 0) && (
                <p className="text-zinc-700 text-xs">
                  Upload screenshot profil pemain ini untuk melihat atribut detail
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

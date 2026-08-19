import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Upload, Crosshair, Users, Shield, MessageSquare, ArrowRight } from "lucide-react"

const quickActions = [
  {
    href: "/upload",
    icon: Upload,
    label: "Upload Screenshot",
    desc: "Extract data dari screenshot FM kamu",
    color: "emerald",
  },
  {
    href: "/tactics",
    icon: Crosshair,
    label: "Analisis Taktik",
    desc: "Lihat formasi dan instruksi tim",
    color: "blue",
  },
  {
    href: "/players",
    icon: Users,
    label: "Analisis Pemain",
    desc: "Atribut dan rating tiap pemain",
    color: "violet",
  },
  {
    href: "/squad",
    icon: Shield,
    label: "Overview Squad",
    desc: "Kekuatan dan kelemahan squad",
    color: "amber",
  },
  {
    href: "/chat",
    icon: MessageSquare,
    label: "Tanya AI",
    desc: "Ceritakan kendala tim kamu",
    color: "rose",
  },
]

const colorMap: Record<string, string> = {
  emerald: "text-emerald-400 bg-emerald-500/10",
  blue: "text-blue-400 bg-blue-500/10",
  violet: "text-violet-400 bg-violet-500/10",
  amber: "text-amber-400 bg-amber-500/10",
  rose: "text-rose-400 bg-rose-500/10",
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: squads } = await supabase
    .from("squads")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(3)

  const { count: playerCount } = await supabase
    .from("players")
    .select("*", { count: "exact", head: true })
    .in("squad_id", squads?.map((s) => s.id) ?? [])

  const { count: screenshotCount } = await supabase
    .from("screenshots")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <p className="text-zinc-500 text-sm">Selamat datang kembali</p>
        <h1 className="text-white text-xl font-semibold mt-0.5">
          {user.email?.split("@")[0]}
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {[
          { label: "Squad", value: squads?.length ?? 0 },
          { label: "Pemain", value: playerCount ?? 0 },
          { label: "Screenshot", value: screenshotCount ?? 0 },
        ].map(({ label, value }) => (
          <div key={label} className="bg-zinc-900/50 border border-zinc-800/60 rounded-lg px-4 py-3">
            <p className="text-zinc-500 text-xs mb-1">{label}</p>
            <p className="text-white text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-2">
        <h2 className="text-zinc-400 text-xs font-medium uppercase tracking-wider mb-3">Menu</h2>
        <div className="grid grid-cols-1 gap-2">
          {quickActions.map(({ href, icon: Icon, label, desc, color }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-4 bg-zinc-900/50 border border-zinc-800/60 hover:border-zinc-700 rounded-lg px-4 py-3 transition-colors group"
            >
              <div className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 ${colorMap[color]}`}>
                <Icon size={15} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium">{label}</p>
                <p className="text-zinc-500 text-xs">{desc}</p>
              </div>
              <ArrowRight size={14} className="text-zinc-700 group-hover:text-zinc-500 transition-colors flex-shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

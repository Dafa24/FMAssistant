"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import {
  LayoutDashboard,
  Upload,
  Crosshair,
  Users,
  Shield,
  MessageSquare,
  LogOut,
} from "lucide-react"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload Screenshot", icon: Upload },
  { href: "/tactics", label: "Taktik", icon: Crosshair },
  { href: "/players", label: "Pemain", icon: Users },
  { href: "/squad", label: "Squad", icon: Shield },
  { href: "/chat", label: "AI Chat", icon: MessageSquare },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  return (
    <aside className="w-56 bg-[#0d1117] border-r border-zinc-800/60 flex flex-col h-screen fixed left-0 top-0">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-zinc-800/60">
        <Link href="/dashboard" className="inline-flex items-center gap-2">
          <div className="w-7 h-7 bg-emerald-500 rounded-sm flex items-center justify-center flex-shrink-0">
            <span className="text-black font-bold text-xs">FM</span>
          </div>
          <span className="text-white font-semibold text-sm tracking-tight">FM Assistant</span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
              }`}
            >
              <Icon size={15} strokeWidth={active ? 2 : 1.5} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="px-2 py-3 border-t border-zinc-800/60">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-zinc-500 hover:text-red-400 hover:bg-red-500/5 transition-colors w-full"
        >
          <LogOut size={15} strokeWidth={1.5} />
          Keluar
        </button>
      </div>
    </aside>
  )
}

import Link from "next/link"
import { ArrowRight, Upload, Crosshair, MessageSquare } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      {/* Nav */}
      <nav className="border-b border-zinc-800/60 px-6 py-4 flex items-center justify-between max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-emerald-500 rounded-sm flex items-center justify-center">
            <span className="text-black font-bold text-xs">FM</span>
          </div>
          <span className="font-semibold text-sm tracking-tight">FM Assistant</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-zinc-400 hover:text-white text-sm transition-colors">
            Masuk
          </Link>
          <Link
            href="/register"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm px-3 py-1.5 rounded-md transition-colors"
          >
            Mulai Gratis
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-6">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
          <span className="text-emerald-400 text-xs">Powered by Google Gemini</span>
        </div>

        <h1 className="text-4xl font-bold tracking-tight mb-4 leading-tight">
          Analisis tim Football Manager<br />
          <span className="text-emerald-400">lebih cerdas, lebih cepat</span>
        </h1>

        <p className="text-zinc-400 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
          Upload screenshot FM kamu. AI extract data otomatis.
          Analisis taktik, pemain, dan squad — lalu tanya chatbot untuk saran konkret.
        </p>

        <Link
          href="/register"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-md text-sm font-medium transition-colors"
        >
          Mulai Gratis
          <ArrowRight size={15} />
        </Link>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              icon: Upload,
              label: "Upload Screenshot",
              desc: "Upload screenshot dari FM — taktik, pemain, atau squad. AI extract data secara otomatis menggunakan Gemini Vision.",
              color: "emerald",
            },
            {
              icon: Crosshair,
              label: "Analisis Mendalam",
              desc: "Visualisasi formasi lapangan, breakdown atribut pemain, dan overview kekuatan squad per lini.",
              color: "blue",
            },
            {
              icon: MessageSquare,
              label: "Chatbot AI Analyst",
              desc: "Ceritakan kendala tim kamu. AI punya konteks data squad kamu dan memberikan saran taktis konkret.",
              color: "violet",
            },
          ].map(({ icon: Icon, label, desc, color }) => (
            <div key={label} className="bg-zinc-900/50 border border-zinc-800/60 rounded-lg p-5">
              <div className={`w-8 h-8 rounded-md flex items-center justify-center mb-4 ${
                color === "emerald" ? "bg-emerald-500/10 text-emerald-400" :
                color === "blue" ? "bg-blue-500/10 text-blue-400" :
                "bg-violet-500/10 text-violet-400"
              }`}>
                <Icon size={15} />
              </div>
              <h3 className="text-white font-medium text-sm mb-2">{label}</h3>
              <p className="text-zinc-500 text-xs leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

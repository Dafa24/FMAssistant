"use client"

import { useState, useEffect, useRef } from "react"
import { Send, Loader2, Bot, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import ReactMarkdown from "react-markdown"

type Message = { role: "user" | "assistant"; content: string }

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [squadId, setSquadId] = useState<string | null>(null)
  const [squadName, setSquadName] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Load squad terbaru
      const { data: squads } = await supabase
        .from("squads")
        .select("id, name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)

      if (squads?.[0]) {
        setSquadId(squads[0].id)
        setSquadName(squads[0].name)

        // Load riwayat chat
        const { data: history } = await supabase
          .from("messages")
          .select("role, content")
          .eq("user_id", user.id)
          .eq("squad_id", squads[0].id)
          .order("created_at", { ascending: true })
          .limit(50)

        if (history?.length) {
          setMessages(history as Message[])
        }
      }
    }
    init()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMsg = input.trim()
    setInput("")
    setMessages((prev) => [...prev, { role: "user", content: userMsg }])
    setLoading(true)

    // Tambah placeholder AI
    setMessages((prev) => [...prev, { role: "assistant", content: "" }])

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, squad_id: squadId }),
      })

      if (!res.ok || !res.body) {
        throw new Error("API error")
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        fullText += decoder.decode(value, { stream: true })
        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = { role: "assistant", content: fullText }
          return updated
        })
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          role: "assistant",
          content: "Maaf, terjadi kesalahan. Coba lagi.",
        }
        return updated
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b border-zinc-800/60 px-6 py-4 flex-shrink-0">
        <h1 className="text-white text-sm font-semibold">FM Assistant AI</h1>
        <p className="text-zinc-500 text-xs">
          {squadName ? `Konteks: ${squadName}` : "Belum ada squad — upload screenshot dulu"}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center">
              <Bot size={20} className="text-emerald-400" />
            </div>
            <div>
              <p className="text-zinc-400 text-sm font-medium">FM Assistant siap membantu</p>
              <p className="text-zinc-600 text-xs mt-1">Tanyakan kendala tim, saran taktik, atau analisis pemain</p>
            </div>
            <div className="grid grid-cols-1 gap-2 max-w-sm w-full">
              {[
                "Kenapa tim saya kesulitan mencetak gol?",
                "Formasi apa yang cocok untuk menyerang?",
                "Siapa pemain terbaik di squad saya?",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="text-left text-xs text-zinc-400 hover:text-white bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-3 py-2 rounded-lg transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 ${
              msg.role === "user"
                ? "bg-zinc-800 text-zinc-400"
                : "bg-emerald-500/10 text-emerald-400"
            }`}>
              {msg.role === "user" ? <User size={13} /> : <Bot size={13} />}
            </div>
            <div className={`max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
              <div className={`px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-zinc-800 text-white whitespace-pre-wrap"
                  : "bg-zinc-900/80 border border-zinc-800/60 text-zinc-200"
              }`}>
                {msg.role === "user" ? msg.content : msg.content ? (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      strong: ({ children }) => <strong className="text-white font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="text-zinc-300">{children}</em>,
                      ul: ({ children }) => <ul className="list-disc list-inside space-y-1 mb-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-2">{children}</ol>,
                      li: ({ children }) => <li className="text-zinc-200">{children}</li>,
                      h1: ({ children }) => <h1 className="text-white font-bold text-base mb-2">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-white font-semibold text-sm mb-1.5">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-zinc-200 font-semibold text-sm mb-1">{children}</h3>,
                      code: ({ children }) => <code className="bg-zinc-800 text-emerald-400 px-1 py-0.5 rounded text-xs">{children}</code>,
                      blockquote: ({ children }) => <blockquote className="border-l-2 border-emerald-500/50 pl-3 text-zinc-400 my-2">{children}</blockquote>,
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                ) : loading && i === messages.length - 1 ? (
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <Loader2 size={12} className="animate-spin" />
                    <span className="text-xs">Sedang mengetik...</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-zinc-800/60 px-6 py-4 flex-shrink-0">
        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanyakan kendala tim kamu..."
            disabled={loading}
            className="flex-1 bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 focus-visible:ring-emerald-500/50 focus-visible:border-emerald-500/50 h-9 text-sm"
          />
          <Button
            type="submit"
            disabled={!input.trim() || loading}
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-500 text-white h-9 px-3 transition-colors disabled:opacity-50"
          >
            <Send size={14} />
          </Button>
        </form>
      </div>
    </div>
  )
}

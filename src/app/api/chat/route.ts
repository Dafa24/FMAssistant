import { createClient } from "@/lib/supabase/server"
import { geminiFlash } from "@/lib/gemini"
import { CHAT_SYSTEM_PROMPT } from "@/lib/prompts"
import { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response("Unauthorized", { status: 401 })

  const { message, squad_id } = await req.json()
  if (!message) return new Response("message wajib diisi", { status: 400 })

  // Load context squad
  let squadContext = "User belum upload data squad."
  if (squad_id) {
    const { data: squad } = await supabase
      .from("squads")
      .select("*, players(*)")
      .eq("id", squad_id)
      .single()

    if (squad) {
      const playerList = (squad.players as Array<Record<string, unknown>>)
        .map((p) => `- ${p.name} (${p.position}, Age: ${p.age}, Rating: ${p.rating ?? "N/A"})`)
        .join("\n")

      squadContext = `
Nama Squad: ${squad.name}
Formasi: ${squad.formation ?? "Belum diset"}
Mentality: ${squad.mentality ?? "Belum diset"}
Taktik: ${squad.tactic_style ?? "Belum diset"}

Daftar Pemain:
${playerList || "Belum ada pemain"}
`.trim()
    }
  }

  // Load riwayat chat (5 pesan terakhir)
  const { data: history } = await supabase
    .from("messages")
    .select("role, content")
    .eq("user_id", user.id)
    .eq("squad_id", squad_id ?? "")
    .order("created_at", { ascending: false })
    .limit(10)

  const chatHistory = (history ?? []).reverse().map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }))

  // Simpan pesan user
  await supabase.from("messages").insert({
    user_id: user.id,
    squad_id: squad_id ?? null,
    role: "user",
    content: message,
  })

  // Streaming response Gemini
  const chat = geminiFlash.startChat({
    systemInstruction: { role: "system", parts: [{ text: CHAT_SYSTEM_PROMPT(squadContext) }] },
    history: chatHistory,
  })

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      let fullResponse = ""

      try {
        const result = await chat.sendMessageStream(message)
        for await (const chunk of result.stream) {
          const text = chunk.text()
          fullResponse += text
          controller.enqueue(encoder.encode(text))
        }

        // Simpan response AI ke DB
        await supabase.from("messages").insert({
          user_id: user.id,
          squad_id: squad_id ?? null,
          role: "assistant",
          content: fullResponse,
        })
      } catch (err) {
        console.error("Gemini chat error:", err)
        controller.enqueue(encoder.encode("Maaf, terjadi error. Coba lagi."))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
    },
  })
}

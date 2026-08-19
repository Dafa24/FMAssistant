import { createClient } from "@/lib/supabase/server"
import { geminiFlash } from "@/lib/gemini"
import { VISION_PROMPTS } from "@/lib/prompts"
import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get("file") as File
  const type = formData.get("type") as "tactic" | "player" | "squad"
  const squadId = formData.get("squad_id") as string | null

  if (!file || !type) {
    return NextResponse.json({ error: "file dan type wajib diisi" }, { status: 400 })
  }

  // Upload ke Supabase Storage
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)
  const ext = file.name.split(".").pop() ?? "png"
  const storagePath = `${user.id}/${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from("screenshots")
    .upload(storagePath, buffer, { contentType: file.type })

  if (uploadError) {
    return NextResponse.json({ error: "Gagal upload gambar: " + uploadError.message }, { status: 500 })
  }

  const { data: { publicUrl } } = supabase.storage.from("screenshots").getPublicUrl(storagePath)

  // Kirim ke Gemini Vision
  const prompt = VISION_PROMPTS[type]
  const imageData = {
    inlineData: { data: buffer.toString("base64"), mimeType: file.type as "image/png" | "image/jpeg" | "image/webp" },
  }

  let extractedData: Record<string, unknown> = {}
  try {
    const result = await geminiFlash.generateContent([prompt, imageData])
    const text = result.response.text().trim()
    // Strip markdown code blocks jika ada
    const clean = text.replace(/^```json\n?/, "").replace(/^```\n?/, "").replace(/\n?```$/, "")
    extractedData = JSON.parse(clean)
  } catch (err) {
    console.error("Gemini parse error:", err)
    return NextResponse.json({ error: "Gagal extract data dari gambar. Pastikan screenshot dari Football Manager." }, { status: 422 })
  }

  // Simpan ke DB
  const { data: screenshot, error: dbError } = await supabase
    .from("screenshots")
    .insert({
      user_id: user.id,
      squad_id: squadId ?? null,
      storage_url: publicUrl,
      type,
      extracted_data: extractedData,
    })
    .select()
    .single()

  if (dbError) {
    return NextResponse.json({ error: "Gagal simpan ke database" }, { status: 500 })
  }

  // Jika tipe squad — buat squad + insert players
  if (type === "squad" && extractedData.players) {
    const squadName = (extractedData.squad_name as string) ?? "Squad Baru"
    const { data: squad } = await supabase
      .from("squads")
      .insert({ user_id: user.id, name: squadName })
      .select()
      .single()

    if (squad) {
      const players = (extractedData.players as Array<Record<string, unknown>>).map((p) => ({
        squad_id: squad.id,
        name: p.name,
        position: p.position,
        age: p.age,
        nationality: p.nationality,
        rating: p.rating,
        value: p.value,
        attributes: {},
      }))
      await supabase.from("players").insert(players)
      // Update screenshot dengan squad_id
      await supabase.from("screenshots").update({ squad_id: squad.id }).eq("id", screenshot.id)
    }
  }

  // Jika tipe tactic — update squad atau buat baru
  if (type === "tactic" && extractedData.formation) {
    if (squadId) {
      await supabase.from("squads").update({
        formation: extractedData.formation,
        mentality: extractedData.mentality,
        tactic_style: extractedData.tactic_style,
        team_instructions: extractedData.team_instructions,
      }).eq("id", squadId)
    } else {
      const { data: squad } = await supabase.from("squads").insert({
        user_id: user.id,
        name: "Squad Saya",
        formation: extractedData.formation,
        mentality: extractedData.mentality,
        tactic_style: extractedData.tactic_style,
        team_instructions: extractedData.team_instructions,
      }).select().single()
      if (squad) {
        await supabase.from("screenshots").update({ squad_id: squad.id }).eq("id", screenshot.id)
      }
    }
  }

  // Jika tipe player — insert player ke squad
  if (type === "player" && extractedData.name) {
    if (squadId) {
      await supabase.from("players").insert({
        squad_id: squadId,
        name: extractedData.name,
        position: extractedData.position,
        other_positions: extractedData.other_positions ?? [],
        age: extractedData.age,
        nationality: extractedData.nationality,
        value: extractedData.value,
        wage: extractedData.wage,
        attributes: extractedData.attributes ?? {},
      })
    }
  }

  return NextResponse.json({ success: true, data: extractedData, screenshot_id: screenshot.id })
}

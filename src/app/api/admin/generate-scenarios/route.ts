import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getSession } from "@/lib/session";
import { logAuditAs } from "@/lib/audit";

export const maxDuration = 60;

const SCENARIO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    scenarios: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          titleTR: { type: "string" },
          titleEN: { type: "string" },
          channel: { type: "string", enum: ["email", "sms"] },
          correctAnswer: { type: "string", enum: ["PHISHING", "LEGITIMATE"] },
          senderTR: { type: "string" },
          bodyTR: { type: "string" },
          bodyEN: { type: "string" },
          redFlagsTR: { type: "array", items: { type: "string" } },
          explanationTR: { type: "string" },
          explanationEN: { type: "string" },
        },
        required: [
          "titleTR",
          "titleEN",
          "channel",
          "correctAnswer",
          "senderTR",
          "bodyTR",
          "bodyEN",
          "redFlagsTR",
          "explanationTR",
          "explanationEN",
        ],
      },
    },
  },
  required: ["scenarios"],
} as const;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY tanımlı değil. .env dosyasına ekleyin." },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    department?: string;
    count?: number;
    channel?: "email" | "sms" | "any";
  };
  const department = (body.department || "genel ofis çalışanları").slice(0, 120);
  const count = Math.min(Math.max(body.count ?? 3, 1), 5);
  const channel = body.channel === "email" || body.channel === "sms" ? body.channel : "any";

  const channelInstruction =
    channel === "any"
      ? "E-posta ve SMS senaryolarını karıştır."
      : channel === "email"
      ? "Yalnızca e-posta senaryoları üret."
      : "Yalnızca SMS senaryoları üret.";

  const prompt = `Sen bir siber güvenlik farkındalık eğitimi uzmanısın. "${department}" departmanı için ${count} adet gerçekçi phishing (kimlik avı) eğitim senaryosu üret.

Kurallar:
- Senaryoların çoğu PHISHING olmalı, ancak en az biri LEGITIMATE (güvenli/gerçek) olsun ki kullanıcılar ayırt etmeyi öğrensin.
- ${channelInstruction}
- Her senaryo bu departmanın günlük işine uygun, ikna edici ve gerçekçi olmalı.
- redFlagsTR: PHISHING senaryolar için kullanıcının fark etmesi gereken ipuçlarını listele (LEGITIMATE ise neden güvenli olduğunu açıklayan ipuçları).
- bodyTR/bodyEN: e-posta veya SMS metninin tamamı (gönderen, konu, içerik).
- senderTR: gönderen adı/adresi (örn. "IT Destek <support@sirket-tr.com>" veya bir telefon numarası).
- Türkçe (TR) ve İngilizce (EN) alanları doldur.
- Gerçek marka adlarını taklit eden ama sahte olan alan adları kullanabilirsin (eğitim amaçlı).`;

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 8000,
      output_config: { format: { type: "json_schema", schema: SCENARIO_SCHEMA } },
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "Model boş yanıt döndürdü." }, { status: 502 });
    }

    let parsed: { scenarios: unknown[] };
    try {
      parsed = JSON.parse(textBlock.text);
    } catch {
      return NextResponse.json({ error: "Model yanıtı ayrıştırılamadı." }, { status: 502 });
    }

    await logAuditAs(session, "ai.generate_scenarios", `${parsed.scenarios?.length ?? 0} senaryo üretildi (${department})`);

    return NextResponse.json({ scenarios: parsed.scenarios ?? [] });
  } catch (e) {
    console.error("AI senaryo üretimi hatası:", e);
    return NextResponse.json(
      { error: `Üretim başarısız: ${(e as Error).message}` },
      { status: 502 }
    );
  }
}

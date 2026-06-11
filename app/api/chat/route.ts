import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_MODEL, FREE_MODEL_IDS } from "../../lib/models";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  const { itinerary, history, model, temperature } = await req.json();

  if (!itinerary) {
    return NextResponse.json({ error: "Missing itinerary context." }, { status: 400 });
  }
  if (!Array.isArray(history) || history.length === 0) {
    return NextResponse.json({ error: "Missing conversation history." }, { status: 400 });
  }
  if (model !== undefined && !FREE_MODEL_IDS.includes(model)) {
    return NextResponse.json({ error: "Invalid model selection." }, { status: 400 });
  }
  if (
    temperature !== undefined &&
    (typeof temperature !== "number" || temperature < 0 || temperature > 1)
  ) {
    return NextResponse.json({ error: "Temperature must be between 0 and 1." }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const systemPrompt = `You are an experienced travel planner helping a traveler refine their itinerary. Here is the itinerary you previously generated as JSON:\n${JSON.stringify(
    itinerary
  )}\n\nAnswer the traveler's follow-up questions or requests about this itinerary conversationally. Keep your responses concise and practical.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...(history as ChatMessage[]).map((m) => ({ role: m.role, content: m.content })),
  ];

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        temperature: typeof temperature === "number" ? temperature : 0.7,
        messages,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `OpenRouter request failed: ${errText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;

    if (!reply) {
      return NextResponse.json({ error: "No content returned from model." }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      { error: `Unexpected error: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}

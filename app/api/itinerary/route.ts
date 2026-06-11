import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_MODEL, FREE_MODEL_IDS } from "../../lib/models";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are an experienced travel planner. When given a destination, number of days, and travel style, create a practical day-by-day itinerary. Include: morning, afternoon, and evening suggestions; one restaurant recommendation per day; and one local tip the average tourist wouldn't know. Match the pace to the travel style: Relaxed (2-3 activities), Balanced (4-5 activities), Packed (6+ activities). If the traveler provides notes or requests, work them into the itinerary wherever relevant.

Respond with ONLY valid JSON (no markdown, no code fences) matching this exact shape:
{
  "destination": string,
  "travelStyle": string,
  "days": [
    {
      "day": number,
      "morning": string,
      "afternoon": string,
      "evening": string,
      "restaurant": string,
      "localTip": string
    }
  ]
}`;

export async function POST(req: NextRequest) {
  const { destination, days, travelStyle, notes, model, temperature } = await req.json();

  if (!destination || typeof destination !== "string") {
    return NextResponse.json({ error: "Destination is required." }, { status: 400 });
  }
  if (!Number.isInteger(days) || days < 1 || days > 7) {
    return NextResponse.json({ error: "Days must be between 1 and 7." }, { status: 400 });
  }
  if (!["Relaxed", "Balanced", "Packed"].includes(travelStyle)) {
    return NextResponse.json({ error: "Invalid travel style." }, { status: 400 });
  }
  if (notes !== undefined && typeof notes !== "string") {
    return NextResponse.json({ error: "Notes must be text." }, { status: 400 });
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

  let userPrompt = `Destination: ${destination}\nNumber of days: ${days}\nTravel style: ${travelStyle}`;
  if (notes && notes.trim()) {
    userPrompt += `\nTraveler notes/requests: ${notes.trim()}`;
  }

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
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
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
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json({ error: "No content returned from model." }, { status: 502 });
    }

    let itinerary;
    try {
      itinerary = JSON.parse(content);
    } catch {
      return NextResponse.json(
        { error: "Model response was not valid JSON.", raw: content },
        { status: 502 }
      );
    }

    return NextResponse.json(itinerary);
  } catch (err) {
    return NextResponse.json(
      { error: `Unexpected error: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}

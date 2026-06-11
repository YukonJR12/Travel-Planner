"use client";

import { useState } from "react";
import { FREE_MODELS, DEFAULT_MODEL } from "./lib/models";

type TravelStyle = "Relaxed" | "Balanced" | "Packed";

type ItineraryDay = {
  day: number;
  morning: string;
  afternoon: string;
  evening: string;
  restaurant: string;
  localTip: string;
};

type Itinerary = {
  destination: string;
  travelStyle: string;
  days: ItineraryDay[];
};

type ChatMessage = { role: "user" | "assistant"; content: string };

const TRAVEL_STYLES: { value: TravelStyle; emoji: string; description: string }[] = [
  { value: "Relaxed", emoji: "🍹", description: "2-3 activities/day" },
  { value: "Balanced", emoji: "🏖️", description: "4-5 activities/day" },
  { value: "Packed", emoji: "🌞", description: "6+ activities/day" },
];

function itineraryToText(itinerary: Itinerary): string {
  const lines = [`${itinerary.destination} — ${itinerary.travelStyle}`, ""];
  for (const day of itinerary.days) {
    lines.push(`Day ${day.day}`);
    lines.push(`  Morning: ${day.morning}`);
    lines.push(`  Afternoon: ${day.afternoon}`);
    lines.push(`  Evening: ${day.evening}`);
    lines.push(`  Restaurant: ${day.restaurant}`);
    lines.push(`  Local tip: ${day.localTip}`);
    lines.push("");
  }
  return lines.join("\n").trim();
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin text-white"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  );
}

export default function Home() {
  const [destination, setDestination] = useState("");
  const [numDays, setNumDays] = useState(3);
  const [travelStyle, setTravelStyle] = useState<TravelStyle>("Balanced");
  const [notes, setNotes] = useState("");
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [temperature, setTemperature] = useState(0.7);

  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setItinerary(null);
    setChatHistory([]);
    setChatError(null);
    setCopied(false);

    try {
      const res = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, days: numDays, travelStyle, notes, model, temperature }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate itinerary.");
      }

      setItinerary(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!itinerary) return;
    try {
      await navigator.clipboard.writeText(itineraryToText(itinerary));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy to clipboard.");
    }
  }

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || !itinerary) return;

    const newHistory: ChatMessage[] = [...chatHistory, { role: "user", content: chatInput.trim() }];
    setChatHistory(newHistory);
    setChatInput("");
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itinerary, history: newHistory, model, temperature }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to get a response.");
      }

      setChatHistory([...newHistory, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setChatError((err as Error).message);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center">
      <main className="flex w-full max-w-2xl flex-col gap-8 px-6 py-12">
        <header className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-orange-600">
            ☀️ Sunny Trip Planner 🌴
          </h1>
          <p className="mt-2 text-teal-800/80">
            Tell us where you&apos;re headed and we&apos;ll whip up a day-by-day itinerary made for sunshine.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-3xl border border-white/60 bg-white/70 p-6 shadow-lg backdrop-blur-sm"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="destination" className="text-sm font-semibold text-teal-900">
              🗺️ Destination
            </label>
            <input
              id="destination"
              type="text"
              required
              placeholder="e.g. Lisbon, Portugal"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="rounded-xl border border-orange-200 bg-white/90 px-3 py-2 text-teal-950 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="days" className="text-sm font-semibold text-teal-900">
              🏝️ Number of days: {numDays}
            </label>
            <input
              id="days"
              type="range"
              min={1}
              max={7}
              value={numDays}
              onChange={(e) => setNumDays(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
            <div className="flex justify-between text-xs text-teal-700/70">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-teal-900">🎒 Travel style</span>
            <div className="grid grid-cols-3 gap-2">
              {TRAVEL_STYLES.map(({ value, emoji, description }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTravelStyle(value)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                    travelStyle === value
                      ? "border-orange-400 bg-gradient-to-br from-orange-400 to-yellow-300 text-white shadow-md"
                      : "border-orange-100 bg-white/80 text-teal-800 hover:border-orange-300"
                  }`}
                >
                  <span className="text-lg">{emoji}</span>
                  <span>{value}</span>
                  <span className="text-[11px] font-normal opacity-80">{description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="notes" className="text-sm font-semibold text-teal-900">
              📝 Anything else you want to do or note?
            </label>
            <textarea
              id="notes"
              rows={3}
              placeholder="e.g. I love seafood, want a beach day, traveling with kids, avoid hiking..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="resize-none rounded-xl border border-orange-200 bg-white/90 px-3 py-2 text-teal-950 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="model" className="text-sm font-semibold text-teal-900">
                🤖 Model
              </label>
              <select
                id="model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-xl border border-orange-200 bg-white/90 px-3 py-2 text-teal-950 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
              >
                {FREE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="temperature" className="text-sm font-semibold text-teal-900">
                🌡️ Creativity: {temperature.toFixed(1)}
              </label>
              <input
                id="temperature"
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="mt-2 w-full accent-orange-500"
              />
              <div className="flex justify-between text-xs text-teal-700/70">
                <span>Precise</span>
                <span>Creative</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !destination}
            className="mt-2 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-400 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading && <Spinner />}
            {loading ? "Packing your itinerary..." : "Generate itinerary ☀️"}
          </button>
        </form>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <section className="flex flex-col gap-4">
            {Array.from({ length: numDays }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col gap-3 rounded-3xl border border-white/60 bg-white/60 p-5 shadow-md backdrop-blur-sm"
              >
                <div className="h-5 w-24 animate-pulse rounded bg-orange-200/70" />
                <div className="flex flex-col gap-2">
                  <div className="h-3 w-full animate-pulse rounded bg-teal-100" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-teal-100" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-teal-100" />
                  <div className="h-3 w-4/5 animate-pulse rounded bg-teal-100" />
                </div>
              </div>
            ))}
          </section>
        )}

        {itinerary && (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-teal-900">
                🌍 {itinerary.destination} &mdash; {itinerary.travelStyle} ({itinerary.days.length}{" "}
                {itinerary.days.length === 1 ? "day" : "days"})
              </h2>
              <button
                type="button"
                onClick={handleCopy}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-orange-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-teal-800 shadow-sm transition-colors hover:border-orange-300"
              >
                {copied ? "✅ Copied!" : "📋 Copy"}
              </button>
            </div>

            {itinerary.days.map((day) => (
              <div
                key={day.day}
                className="flex flex-col gap-3 rounded-3xl border border-white/60 bg-white/80 p-5 shadow-md backdrop-blur-sm"
              >
                <h3 className="text-lg font-bold text-orange-600">
                  Day {day.day}
                </h3>
                <div className="flex flex-col gap-2 text-sm text-teal-950">
                  <p>🌅 <span className="font-semibold">Morning:</span> {day.morning}</p>
                  <p>☀️ <span className="font-semibold">Afternoon:</span> {day.afternoon}</p>
                  <p>🌇 <span className="font-semibold">Evening:</span> {day.evening}</p>
                  <p>🍽️ <span className="font-semibold">Restaurant:</span> {day.restaurant}</p>
                  <p className="rounded-xl bg-gradient-to-r from-yellow-100 to-orange-100 p-2">
                    💡 <span className="font-semibold">Local tip:</span> {day.localTip}
                  </p>
                </div>
              </div>
            ))}

            <div className="flex flex-col gap-3 rounded-3xl border border-white/60 bg-white/70 p-5 shadow-lg backdrop-blur-sm">
              <h3 className="text-sm font-semibold text-teal-900">💬 Ask about your itinerary</h3>

              {chatHistory.length > 0 && (
                <div className="flex flex-col gap-2">
                  {chatHistory.map((msg, i) => (
                    <div
                      key={i}
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                        msg.role === "user"
                          ? "self-end bg-gradient-to-r from-orange-400 to-yellow-300 text-white"
                          : "self-start bg-teal-50 text-teal-950"
                      }`}
                    >
                      {msg.content}
                    </div>
                  ))}
                </div>
              )}

              {chatError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  <span>⚠️</span>
                  <span>{chatError}</span>
                </div>
              )}

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Can you swap day 2's restaurant for something vegetarian?"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 rounded-xl border border-orange-200 bg-white/90 px-3 py-2 text-sm text-teal-950 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-400 px-4 py-2 text-sm font-bold text-white shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {chatLoading && <Spinner />}
                  {chatLoading ? "..." : "Send"}
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

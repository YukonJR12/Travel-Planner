"use client";

import { useState } from "react";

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

const TRAVEL_STYLES: TravelStyle[] = ["Relaxed", "Balanced", "Packed"];

export default function Home() {
  const [destination, setDestination] = useState("");
  const [numDays, setNumDays] = useState(3);
  const [travelStyle, setTravelStyle] = useState<TravelStyle>("Balanced");
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setItinerary(null);

    try {
      const res = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, days: numDays, travelStyle }),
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

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 dark:bg-black">
      <main className="flex w-full max-w-2xl flex-col gap-8 px-6 py-12">
        <header className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Travel Planner
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Tell us where you&apos;re going and we&apos;ll build a day-by-day itinerary.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="destination" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Destination
            </label>
            <input
              id="destination"
              type="text"
              required
              placeholder="e.g. Lisbon, Portugal"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="days" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Number of days: {numDays}
            </label>
            <input
              id="days"
              type="range"
              min={1}
              max={7}
              value={numDays}
              onChange={(e) => setNumDays(Number(e.target.value))}
              className="w-full accent-zinc-900 dark:accent-zinc-100"
            />
            <div className="flex justify-between text-xs text-zinc-500">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Travel style</span>
            <div className="grid grid-cols-3 gap-2">
              {TRAVEL_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setTravelStyle(style)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    travelStyle === style
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !destination}
            className="mt-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {loading ? "Generating itinerary..." : "Generate itinerary"}
          </button>
        </form>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}

        {itinerary && (
          <section className="flex flex-col gap-4">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              {itinerary.destination} &mdash; {itinerary.travelStyle} ({itinerary.days.length}{" "}
              {itinerary.days.length === 1 ? "day" : "days"})
            </h2>

            {itinerary.days.map((day) => (
              <div
                key={day.day}
                className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Day {day.day}
                </h3>
                <div className="flex flex-col gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                  <p><span className="font-medium">Morning:</span> {day.morning}</p>
                  <p><span className="font-medium">Afternoon:</span> {day.afternoon}</p>
                  <p><span className="font-medium">Evening:</span> {day.evening}</p>
                  <p><span className="font-medium">Restaurant:</span> {day.restaurant}</p>
                  <p className="rounded-md bg-zinc-100 p-2 dark:bg-zinc-900">
                    <span className="font-medium">Local tip:</span> {day.localTip}
                  </p>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

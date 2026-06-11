# Sunny Trip Planner

A Next.js app where you enter a destination, number of days (1-7), travel style, and optional notes, and an AI generates a day-by-day itinerary via [OpenRouter](https://openrouter.ai).

No database — everything is generated on demand from the form.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create your local environment file by copying the example:
   ```bash
   cp .env.local.example .env.local
   ```

3. Get a free API key from [openrouter.ai/keys](https://openrouter.ai/keys) and paste it into `.env.local`:
   ```
   OPENROUTER_API_KEY=sk-or-v1-your-key-here
   OPENROUTER_MODEL=openai/gpt-oss-120b:free
   ```

   `.env.local` is git-ignored, so your key is never committed or pushed.

4. Run the dev server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) and generate an itinerary.

## How it works

- [app/page.tsx](app/page.tsx) — the form (destination, days, travel style, notes) and itinerary display.
- [app/api/itinerary/route.ts](app/api/itinerary/route.ts) — server-side API route that sends a prompt to OpenRouter and returns the generated itinerary as JSON. The API key is only ever used server-side.

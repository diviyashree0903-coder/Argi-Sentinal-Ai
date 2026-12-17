# AgriSentinel AI

**Detect Early. Protect Better. Grow Smarter.**
An AI crop-health monitoring platform built for Problem Statement 6 (Agriculture & Food Security). It fuses soil sensors, satellite vegetation indices, weather and leaf scans into an explainable stress score for each field zone. Each score comes with targeted, low-input recommendations.

## Run it

```bash
npm install
cp .env.example .env.local   # set JWT_SECRET (any long random string)
npm run dev                  # http://localhost:3000
```

Production: `npm run build && npm start`. The first request creates `.data/db.json` with seeded demo data.

### Demo access

There is no automatic demo login. Sign in at `/login` with one of the seeded accounts below; the login page lists them and has a **Use** button that fills the form. The password for all of them is `Demo@1234`:

| Role    | Email                    |
|---------|--------------------------|
| Farmer  | farmer@demo.agrisentinel.ai |
| Expert  | expert@demo.agrisentinel.ai |
| Manager | manager@demo.agrisentinel.ai|
| Admin   | admin@demo.agrisentinel.ai  |

**Demo Control** (dashboard sidebar) injects scenarios such as drought, a heatwave, fungal-favourable humidity, nutrient decline or a sensor failure, and resets the demo. Sensors, scores, alerts and recommendations react live.

## Languages

The UI is available in **English, ಕನ್ನಡ (Kannada), தமிழ் (Tamil), हिन्दी (Hindi), తెలుగు (Telugu) and മലയാളം (Malayalam)**. Use the language selector in the landing header or the dashboard top bar. The choice is stored locally and saved to the user's profile.

- Dictionaries live in `src/lib/i18n.ts`. English is the source, and any missing key falls back to English. `missingKeys("kn")` lists untranslated keys.
- What's translated: navigation, top bar, banners, status labels, every dashboard page title and description, the landing hero and section headings, and the login and registration forms. Detailed body text, engine explanations and crop data are still in English.
- Translations were machine-assisted. **Have native speakers or agricultural extension staff review them before a field pilot.**
- The AI assistant replies with a localized greeting and caveats. Full answer translation needs an LLM connection (see below).

## Landing page media

`public/media/` holds real screenshots of the running app (desktop at 2160×1350, mobile at 780×1688) and a 42-second H.264 product tour (`tour.mp4`, ~9 MB, with `tour-poster.jpg`). They show the seeded demo farm and its simulated data.
The video loads only when scrolled near, plays muted while visible, and doesn't autoplay for users who prefer reduced motion.

To regenerate after UI changes (needs Google Chrome; no ffmpeg required):

```bash
npm run dev -- -p 3100        # in one terminal
node scripts/media/shots.mjs  # screenshots
node scripts/media/video.mjs  # tour video, rendered from the screenshots
```

## Architecture

A single Next.js 16 app (App Router) with REST route handlers under `/api/v1/*`. The OpenAPI spec is at `/api/v1/openapi` and the docs page at `/docs`.

| Layer | Implementation |
|---|---|
| Auth | bcrypt password hashes, 15-minute HS256 access JWT (HTTP-only cookie), rotating refresh tokens stored hashed with reuse detection, RBAC (farmer/expert/manager/admin), rate limiting, audit log |
| Data | JSON-file datastore (`src/lib/db.ts`) with atomic writes. Its collections mirror the planned MongoDB collections, so it can be swapped for a Mongo adapter |
| Fusion engine | `src/lib/engine.ts`: explainable rule model behind a `StressModel` interface. Outputs a score, status, contributing factors, missing data, confidence and verification steps |
| Leaf scanner | Colour and texture features computed in the browser, then a heuristic classifier (`src/lib/scanner.ts`). Set `AI_SERVICE_URL` to forward images to a trained model service |
| Satellite | Simulated Sentinel-2 NDVI/NDRE/NDMI time series per zone (clearly labelled). Copernicus credentials are a placeholder for real imagery |
| Weather | Live Open-Meteo forecast (no key needed), falling back to a labelled simulation when offline |
| IoT | Virtual ESP32 simulator plus real device ingestion. See [docs/IOT.md](docs/IOT.md) |
| Offline | Service worker, cached API responses, and an IndexedDB queue for scans taken offline |

## Honesty and scope notes

- **Data provenance is always shown.** Each value is tagged Measured, Simulated, Estimated or AI.
- **No invented accuracy numbers.** The leaf classifier is a heuristic and isn't a validated model. The UI says so, and expert review is built into the workflow.
- **RGB photos can't detect pre-symptomatic stress.** Early warning comes from combining sensors, indices and weather risk, and it's always presented as *potential* stress to verify.
- **A vegetation index alone is never treated as proof of disease.**
- **No pesticide or fertilizer dosages are generated.** Recommendations point to verification, IPM and local extension or label guidance.
- Sustainability savings are estimates, and their assumptions are listed on the Reports page.
- Deviations from the original spec, made to run without Docker or MongoDB: one Next.js app instead of an Express/Python monorepo, a JSON store instead of Mongo, a simulated satellite feed, and a heuristic model in place of a trained CNN. Each has an adapter seam for the real service.

## Environment

See `.env.example`. Secrets live only on the server, and nothing sensitive is shipped to the browser.

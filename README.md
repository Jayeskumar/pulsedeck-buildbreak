# PulseDeck — Realtime Incident & Release War Room

> Built for **Convex Build Break — Week 2** (`https://buildbreak.sh`)
> **Partner Stack:** Convex · Firecrawl · Sentry

**PulseDeck** is a real-time collaborative incident and release war room for engineering teams shipping during Shipmas and peak traffic windows. Every status transition, responder presence heartbeat, timeline update, mitigation checklist toggle, Sentry fault alert, and Firecrawl-ingested runbook syncs instantaneously across every open browser tab via Convex.

---

## Why PulseDeck?

During a live production incident, engineers bounce between error trackers, stale docs, and slow chat threads. PulseDeck unifies them into one reactive workspace:

- **Convex Realtime Engine (`convex/schema.ts`, `convex/incidents.ts`):**
  - 5 typed relational tables (`incidents`, `timelineEvents`, `actionItems`, `scrapedSources`, `presence`) with secondary indexes and a full-text `search_incidents` search index.
  - Zero-latency multi-tab sync via `useQuery` and `useMutation`.
  - Automated **SLA Escalation Scheduler** (`ctx.scheduler.runAfter`) that escalates any incident still in `investigating` past its SLA window.
  - **Periodic Cron Job** (`convex/crons.ts`) that cleans up stale war-room presence every 5 minutes.
  - **HTTP Webhook Router** (`convex/http.ts`) exposing `GET /api/health` and `POST /api/sentry-webhook` so Sentry alerts automatically declare incidents in Convex.
- **Firecrawl Runbook Ingestor (`convex/firecrawl.ts`, `convex/firecrawlHelpers.ts`):**
  - Node.js Convex `action` powered by `@mendable/firecrawl-js` (`FirecrawlApp`).
  - Paste any runbook, status page, or docs URL to scrape clean Markdown and automatically extract actionable mitigation checklist items straight into the live incident.
  - Gracefully falls back to HTTP text extraction if `FIRECRAWL_API_KEY` is not yet configured.
- **Sentry Client & Webhook Telemetry (`src/lib/sentry.ts`, `src/App.tsx`, `convex/http.ts`):**
  - Full `@sentry/react` initialization with `browserTracingIntegration`, `Sentry.ErrorBoundary`, and structured war-room breadcrumbs.
  - One-click **Simulate Sentry Fault** button captures a real client exception via Sentry SDK, increments the incident's fault counter, logs a correlated `sentry_alert` timeline entry, and creates a Sentry triage task.

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Start Convex dev deployment (generates .env.local with VITE_CONVEX_URL)
npx convex dev

# 3. (Optional) Configure Firecrawl API key in your Convex deployment
npx convex env set FIRECRAWL_API_KEY fc-your-key

# 4. (Optional) Add VITE_SENTRY_DSN in .env.local for live Sentry event capture

# 5. Start the Vite frontend
npm run dev
```

Open `http://localhost:5173`, click **Seed Demo War Room** to load realistic Shipmas incidents, and open a second tab to see live Convex reactivity in action.

> **Preview Mode:** If `VITE_CONVEX_URL` is not set yet, PulseDeck automatically renders an interactive local preview mode with a setup banner so the UI is immediately explorable. Once `VITE_CONVEX_URL` is set, the app runs 100% on live Convex queries, mutations, and actions.

---

## Project Structure

```text
convex/
  schema.ts            # 5 tables, secondary indexes, search_incidents full-text index
  incidents.ts         # queries, mutations, SLA scheduler, Sentry webhook ingestion, demo seed
  firecrawl.ts         # Node.js Convex action using @mendable/firecrawl-js
  firecrawlHelpers.ts  # internalMutation saving scraped runbooks & extracted tasks
  http.ts              # httpRouter: GET /api/health & POST /api/sentry-webhook
  crons.ts             # 5-minute cron cleaning up stale responder presence
src/
  lib/sentry.ts        # @sentry/react init, breadcrumbs, simulated fault capture
  lib/types.ts         # Shared TypeScript models
  lib/demoFallback.ts  # Interactive fallback only when VITE_CONVEX_URL is unset
  components/
    LiveConvexWarRoom.tsx  # Live Convex useQuery / useMutation / useAction wiring
    WarRoomShell.tsx       # Mission-control layout, KPI strip, full-text search & filters
    IncidentDetail.tsx     # Realtime timeline, Firecrawl ingestor, checklist, Sentry fault trigger
    NewIncidentModal.tsx   # Declare incident modal with SLA timer configuration
hackathon.md           # Official Build Break evidence-based build log
SUBMISSION.md          # Complete Build Break Week 2 submission & deploy guide
```

# Hackathon log

- **Project:** PulseDeck
- **Event:** Build Break
- **What it does:** Realtime incident and Shipmas release war room powered by Convex, Firecrawl runbook ingestion, and Sentry fault telemetry.
- **Live app:** https://jayeskumar.github.io/pulsedeck-buildbreak/ (GitHub Pages; interactive preview mode until VITE_CONVEX_URL is set)
- **Repo:** https://github.com/Jayeskumar/pulsedeck-buildbreak
- **Frontend:** Other (GitHub Pages, deployed by .github/workflows/pages.yml)
- **Convex deployment:** not deployed
- **Components:** none
- **Partner stack:** convex, firecrawl, sentry
- **Convex features:** schema, tables, indexes, full-text search, queries, mutations, actions, HTTP actions, crons, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-25T18:57:31Z
- **Last updated:** 2026-12-25T19:02:00Z

## Partner evidence

- **Convex:** schema, indexes, full-text search, queries, mutations, scheduled SLA escalations, HTTP webhook router, and crons (`convex/schema.ts`, `convex/incidents.ts`, `convex/http.ts`, `convex/crons.ts`, `src/components/LiveConvexWarRoom.tsx`)
- **Firecrawl:** scrapes incident runbook and documentation URLs into Markdown and extracts mitigation checklist items inside a Node.js Convex action (`convex/firecrawl.ts`, `convex/firecrawlHelpers.ts`, `package.json`)
- **Sentry:** browser error boundary, tracing, structured breadcrumbs, simulated fault capture, and Convex Sentry webhook receiver (`src/lib/sentry.ts`, `src/App.tsx`, `convex/http.ts`, `package.json`)

## Log

### 2026-12-25 - ad3afb5
Built the PulseDeck realtime incident war room with a 5-table Convex schema (`incidents`, `timelineEvents`, `actionItems`, `scrapedSources`, `presence`), secondary indexes, and a `search_incidents` full-text search index. Added realtime queries and mutations for incident lifecycle, timeline updates, mitigation checklists, responder presence heartbeats, demo data seeding, and automated SLA escalation via `ctx.scheduler.runAfter`, plus a 5-minute stale-presence cron job and an HTTP router exposing `/api/health` and `/api/sentry-webhook`. Integrated Firecrawl (`@mendable/firecrawl-js`) inside a Node.js Convex action to scrape runbook URLs into checklist items, and integrated Sentry (`@sentry/react`) with an ErrorBoundary, breadcrumbs, and one-click fault capture. Convex features: schema, tables, indexes, full-text search, queries, mutations, actions, HTTP actions, crons, scheduled functions, realtime queries (`convex/schema.ts`, `convex/incidents.ts`, `convex/firecrawl.ts`, `convex/firecrawlHelpers.ts`, `convex/http.ts`, `convex/crons.ts`, `src/components/LiveConvexWarRoom.tsx`, `src/lib/sentry.ts`).

### 2026-12-25 - 7d9ee77
Published the public repository at https://github.com/Jayeskumar/pulsedeck-buildbreak and deployed the frontend to GitHub Pages at https://jayeskumar.github.io/pulsedeck-buildbreak/ via a GitHub Actions workflow (`.github/workflows/pages.yml`). Set Vite `base: "./"` so built assets load under the project-site path (`vite.config.ts`). The Pages build has no `VITE_CONVEX_URL`, so it currently runs in interactive preview mode; the Convex backend is not deployed yet.

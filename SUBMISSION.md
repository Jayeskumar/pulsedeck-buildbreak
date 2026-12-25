# Convex Build Break — Week 2 Submission Package

**Builder:** Jayeskumar M (`jayesakil@gmail.com`, GitHub: `https://github.com/Jayeskumar`)
**Event:** Convex Build Break — Week 2 (`https://buildbreak.sh`)
**Deadline:** Sunday, December 27, 2026 at 11:59 PM PT (**Monday, December 28, 2026 at 1:29 PM IST**)

**Public GitHub Repo:** https://github.com/Jayeskumar/pulsedeck-buildbreak  
**Live URL (GitHub Pages):** https://jayeskumar.github.io/pulsedeck-buildbreak/ — currently the interactive preview mode; it becomes fully live-Convex once `VITE_CONVEX_URL` is set at build time (see Step 3).

---

## 1. Verified Week 2 Rules & Criteria (from `https://buildbreak.sh`)

- **Week 2 Dates:** December 21–27, 2026 (closes Sunday Dec 27 at 11:59 PM PT / Monday Dec 28 at 1:29 PM IST).
- **Prompt / Theme:** Open theme — *"Build anything you like with Convex and the Build Break partner stack."* App must be new (started on or after Dec 14, 2026).
- **Week 2 Prizes:**
  - **Mac mini** (from Hedra `@hedra_labs`)
  - **Glow Skateboard** (from Sentry `@sentry`)
  - **Teenage Engineering EP-1320** (from Convex `@convex`)
  - Partner credits & plans
- **Eligibility:** Global, virtual, 18+ (India is eligible), solo or teams up to 2 people, one submission per person/team per week (editable until Week 2 closes).
- **Required Deliverables:**
  1. Uses **Convex** + **at least one Build Break partner** (PulseDeck uses **Convex + Firecrawl + Sentry**).
  2. **Public GitHub repository** (including `hackathon.md` build log at project root).
  3. **Live public URL** (deployed frontend connected to live Convex deployment).
  4. Submitted via sign-in at **`https://buildbreak.sh`**.
- **Judging:** *"Judges and agents look at each repo and project to confirm the app uses the Build Break partner stack."* (19 judges across Convex, Sentry, Firecrawl, Hedra, WorkOS, etc.; winners announced Friday, January 22, 2027).

---

## 2. Copy-Paste Submission Fields

### Project Title
**PulseDeck**

### Punchy One-Liner / Tagline
Realtime Incident & Release War Room powered by Convex, Firecrawl runbook ingestion, and Sentry fault telemetry.

### Partner Stack (select on `buildbreak.sh` submit form)
- `convex`
- `firecrawl`
- `sentry`

### Full Submission Description
**PulseDeck** is a real-time collaborative incident and Shipmas release war room built with **Convex**, **Firecrawl**, and **Sentry**.

When a production issue hits during a high-traffic deploy, teams waste critical minutes jumping between error trackers, scattered runbooks, and stale status docs. PulseDeck brings the entire incident response loop into one zero-latency reactive workspace:

- **Realtime Multi-Responder War Room (Convex):** Built on 5 relational Convex tables (`incidents`, `timelineEvents`, `actionItems`, `scrapedSources`, `presence`) with secondary indexes and a full-text `search_incidents` search index. Every status change, timeline update, checklist toggle, and responder presence heartbeat syncs instantaneously across all open tabs.
- **Automated SLA Escalation & Cron Hygiene (Convex Scheduler + Crons):** Declaring an incident automatically schedules a Convex `ctx.scheduler.runAfter` check that escalates the incident if it remains `investigating` past its SLA threshold. A 5-minute `cronJobs` interval prunes stale responder presence.
- **Instant Runbook Ingestion (Firecrawl + Convex Actions):** Engineers paste any documentation, status page, or postmortem URL into the war room. A Node.js Convex `action` (`convex/firecrawl.ts`) calls `@mendable/firecrawl-js` to scrape clean Markdown, extracts actionable mitigation steps, and transactionally appends them to the incident checklist and timeline.
- **End-to-End Error Telemetry (Sentry SDK + Convex HTTP Webhooks):** The client integrates `@sentry/react` (`browserTracingIntegration`, `Sentry.ErrorBoundary`, structured breadcrumbs, and one-click fault capture), while `convex/http.ts` exposes `POST /api/sentry-webhook` so live Sentry alerts can automatically open and update incidents in Convex.

---

## 3. Architecture & Convex Features Highlighted

| Layer | Technology | Key Files |
|---|---|---|
| Schema, Indexes & Full-Text Search | Convex (`defineSchema`, `.index`, `.searchIndex`) | `convex/schema.ts` |
| Realtime Queries & Transactional Mutations | Convex (`query`, `mutation`, `useQuery`, `useMutation`) | `convex/incidents.ts`, `src/components/LiveConvexWarRoom.tsx` |
| Scheduled SLA Escalations | Convex (`ctx.scheduler.runAfter`, `internalMutation`) | `convex/incidents.ts` |
| Periodic Cleanup | Convex (`cronJobs`) | `convex/crons.ts` |
| Webhook & Health API | Convex (`httpRouter`, `httpAction`) | `convex/http.ts` |
| Runbook Scraping Action | Firecrawl (`@mendable/firecrawl-js`) inside Convex `"use node"` action | `convex/firecrawl.ts`, `convex/firecrawlHelpers.ts` |
| Client Error & Perf Telemetry | Sentry (`@sentry/react`) | `src/lib/sentry.ts`, `src/App.tsx` |

---

## 4. 60–90 Second Demo Script (Shot-by-Shot)

1. **[0:00–0:10] Hook & Mission Control Overview:**
   - Open PulseDeck side-by-side in **two browser windows** (Window A: `Jayeskumar M`, Window B: `Priya R`).
   - Click **Seed Demo War Room** if empty. Point out the green `Convex Live` pill, KPI strip, and full-text search bar.
2. **[0:10–0:25] Realtime Multi-Tab Sync + Presence:**
   - In Window A, open `INC-201` and notice both responders appear in the live presence pills.
   - Change status from `Investigating` -> `Identified` and check off a mitigation item; show Window B updating instantaneously with zero refresh.
3. **[0:25–0:45] Firecrawl Runbook Ingestor (Convex Action):**
   - Click the quick-fill chip **Try: Convex Debugging Docs** (or paste any live docs URL) and click **Ingest**.
   - Show the Convex `firecrawl.scrapeRunbook` action fetching Markdown, storing the excerpt, logging a `Firecrawl` timeline event, and auto-creating mitigation checklist items in both windows.
4. **[0:45–1:05] Sentry Fault Capture & Webhook Endpoint:**
   - Click **Simulate Sentry Fault** in the incident header.
   - Show the real `@sentry/react` exception capture incrementing the Sentry fault KPI, adding a purple `Sentry` timeline entry with event ID, and creating a triage task — plus mention `POST /api/sentry-webhook` in `convex/http.ts`.
5. **[1:05–1:20] Declare Incident + SLA Scheduler & Wrap:**
   - Click **Declare Incident**, create a `SEV-1` with a 15m SLA timer, and point out the automatic Convex `ctx.scheduler.runAfter` escalation note in the timeline.

---

## 5. Exact Step-by-Step Deploy & Submit Guide (Before Dec 28, 1:29 PM IST)

### Step 1: Create & Deploy the Convex Backend (~3 minutes)
```bash
cd /workspace/convex-build-break

# Log in to Convex and create your project + prod deployment
npx convex login
npx convex deploy

# Optional but recommended: add your Firecrawl API key to Convex prod env
npx convex env set FIRECRAWL_API_KEY fc-your-firecrawl-key --prod
```
Copy the production Convex URL printed by `npx convex deploy` (e.g. `https://your-slug.convex.cloud`).

### Step 2: Push to a Public GitHub Repository under `https://github.com/Jayeskumar` — DONE
```bash
# DONE: public repo created and pushed
# https://github.com/Jayeskumar/pulsedeck-buildbreak

# DONE: GitHub Pages enabled; every push to main rebuilds and deploys dist/
# via .github/workflows/pages.yml -> https://jayeskumar.github.io/pulsedeck-buildbreak/
```

### Step 3: Connect the Frontend to Live Convex (~3 minutes)

The frontend is already live on **GitHub Pages**: https://jayeskumar.github.io/pulsedeck-buildbreak/ (auto-deployed from `main` by `.github/workflows/pages.yml`). To switch it from preview mode to live Convex, the workflow build step already reads the repository variable `VITE_CONVEX_URL` (and optional `VITE_SENTRY_DSN`), so just set it and push any commit to re-deploy:

```bash
gh variable set VITE_CONVEX_URL --repo Jayeskumar/pulsedeck-buildbreak --body https://your-slug.convex.cloud
gh workflow run pages.yml --repo Jayeskumar/pulsedeck-buildbreak   # re-deploys Pages with the Convex URL
```

Alternatively, deploy to Vercel:
1. Import `Jayeskumar/pulsedeck-buildbreak` in Vercel (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Add environment variables in Vercel:
   - `VITE_CONVEX_URL` = `https://your-slug.convex.cloud` (from Step 1)
   - `VITE_SENTRY_DSN` = *(optional — paste your Sentry React DSN for live Sentry dashboard events)*
3. Deploy and open the live URL -> click **Seed Demo War Room** so judges immediately see populated data!

### Step 4: Update `hackathon.md` with Live URLs & Push (~1 minute)
Open `hackathon.md` at the project root and replace:
- `**Live app:**` -> `https://jayeskumar.github.io/pulsedeck-buildbreak/` (DONE)
- `**Repo:**` -> `https://github.com/Jayeskumar/pulsedeck-buildbreak` (DONE)
- `**Frontend:**` -> `Other (GitHub Pages, deployed by .github/workflows/pages.yml)` (DONE)
- `**Convex deployment:** not deployed` -> `https://your-slug.convex.cloud`

Then commit and push:
```bash
git add hackathon.md
git commit -m "chore: add live deployment URLs to hackathon.md"
git push
```

### Step 5: Submit on `https://buildbreak.sh` (~2 minutes)
1. Go to **`https://buildbreak.sh`** and sign in.
2. Click **Submit your app** (for **Week 2**).
3. Paste:
   - **Live URL:** `https://jayeskumar.github.io/pulsedeck-buildbreak/` (or the Vercel URL if deployed there)
   - **Public GitHub Repo:** `https://github.com/Jayeskumar/pulsedeck-buildbreak`
   - **Partner Stack:** `convex`, `firecrawl`, `sentry`
   - **Title & Description:** copy from Section 2 above.
4. Submit before **Monday, December 28, 2026 at 1:29 PM IST** (Sunday Dec 27, 11:59 PM PT).

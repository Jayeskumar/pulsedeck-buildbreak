import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bug,
  CheckCircle2,
  Database,
  Flame,
  Plus,
  Radio,
  Search,
  Sparkles,
} from "lucide-react";
import { isSentryConfigured } from "../lib/sentry";
import type { IncidentStatus, Severity, WarRoomController } from "../lib/types";
import { IncidentDetail } from "./IncidentDetail";
import { NewIncidentModal } from "./NewIncidentModal";

interface Props {
  controller: WarRoomController;
}

export function WarRoomShell({ controller }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const {
    mode,
    incidents,
    metrics,
    selectedId,
    setSelectedId,
    detail,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    severityFilter,
    setSeverityFilter,
    responderName,
    setResponderName,
  } = controller;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await controller.onSeedDemo();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
      {/* Preview Mode Setup Banner (only shown if VITE_CONVEX_URL is not configured yet) */}
      {mode === "preview" && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-5 py-2 text-xs text-amber-200">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Local Preview Mode:</strong> Set{" "}
              <code className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono">
                VITE_CONVEX_URL
              </code>{" "}
              (run{" "}
              <code className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono">
                npx convex dev
              </code>
              ) to switch to live multi-tab Convex realtime sync &amp; Firecrawl
              actions.
            </span>
            <span className="font-mono text-[11px] text-amber-300/90">
              Stack: Convex + Sentry + Firecrawl
            </span>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="border-b border-slate-800/90 bg-[#0b1120]/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white shadow-lg shadow-indigo-500/25">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">
                  PulseDeck
                </h1>
                <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-indigo-300">
                  BUILD BREAK W2
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Realtime Incident &amp; Shipmas Release War Room
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live stack status badges */}
            <div className="hidden items-center gap-1.5 sm:flex">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] ${
                  mode === "live"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    mode === "live"
                      ? "animate-pulse bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />
                {mode === "live" ? "Convex Live" : "Preview Mode"}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1 font-mono text-[11px] text-fuchsia-300">
                <Bug className="h-3 w-3" />
                Sentry {isSentryConfigured ? "DSN" : "SDK"}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] text-orange-300">
                <Flame className="h-3 w-3" />
                Firecrawl
              </span>
            </div>

            {/* Responder identity switcher for multi-tab demos */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1">
              <span className="text-[11px] text-slate-500">Responder:</span>
              <input
                type="text"
                value={responderName}
                onChange={(e) => setResponderName(e.target.value)}
                aria-label="Responder name"
                className="w-28 bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
              />
            </div>

            {incidents && incidents.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {seeding ? "Seeding..." : "Seed Demo War Room"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Declare Incident
            </button>
          </div>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="border-b border-slate-800/80 bg-[#0b101d] px-5 py-3">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 gap-3 sm:grid-cols-5">
          <KpiCard
            icon={<Activity className="h-4 w-4 text-indigo-400" />}
            label="Active Incidents"
            value={metrics?.activeCount ?? "—"}
          />
          <KpiCard
            icon={<AlertTriangle className="h-4 w-4 text-rose-400" />}
            label="SEV-1 Critical"
            value={metrics?.sev1Active ?? "—"}
            highlight={Boolean(metrics && metrics.sev1Active > 0)}
          />
          <KpiCard
            icon={<Bug className="h-4 w-4 text-fuchsia-400" />}
            label="Sentry Faults"
            value={metrics?.totalSentryErrors ?? "—"}
          />
          <KpiCard
            icon={<Flame className="h-4 w-4 text-orange-400" />}
            label="Runbooks Scraped"
            value={metrics?.runbooksIngested ?? "—"}
          />
          <KpiCard
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
            label="Resolved"
            value={metrics?.resolvedCount ?? "—"}
          />
        </div>
      </div>

      {/* Main Split Workspace */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left Incident List Sidebar */}
        <aside className="flex flex-col border-b border-slate-800/90 bg-[#0b101d] lg:col-span-4 lg:border-b-0 lg:border-r xl:col-span-3">
          <div className="space-y-2.5 border-b border-slate-800/80 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Full-text search incidents..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["", "investigating", "monitoring", "resolved"] as (
                | IncidentStatus
                | ""
              )[]).map((st) => (
                <button
                  key={st || "all"}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium capitalize transition ${
                    statusFilter === st
                      ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                      : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {st || "All"}
                </button>
              ))}
              {(["", "SEV-1", "SEV-2"] as (Severity | "")[]).map((sev) =>
                sev ? (
                  <button
                    key={sev}
                    type="button"
                    onClick={() =>
                      setSeverityFilter(severityFilter === sev ? "" : sev)
                    }
                    className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-medium transition ${
                      severityFilter === sev
                        ? "border-rose-500/60 bg-rose-500/20 text-rose-200"
                        : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {sev}
                  </button>
                ) : null
              )}
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {incidents === undefined ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Connecting to Convex...
              </div>
            ) : incidents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-6 text-center">
                <Database className="mx-auto mb-2 h-6 w-6 text-slate-600" />
                <p className="text-xs font-medium text-slate-300">
                  No incidents match
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Seed realistic Shipmas demo data or declare a new incident.
                </p>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeed}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Seed Demo War Room
                </button>
              </div>
            ) : (
              incidents.map((inc) => {
                const selected = inc._id === selectedId;
                const sevBadge =
                  inc.severity === "SEV-1"
                    ? "text-rose-300 bg-rose-500/15 border-rose-500/30"
                    : inc.severity === "SEV-2"
                      ? "text-amber-300 bg-amber-500/15 border-amber-500/30"
                      : "text-sky-300 bg-sky-500/15 border-sky-500/30";
                return (
                  <button
                    key={inc._id}
                    type="button"
                    onClick={() => setSelectedId(inc._id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-indigo-500/60 bg-indigo-500/10 shadow-md shadow-indigo-950/40"
                        : "border-slate-800/80 bg-[#0d1322]/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          {inc.code}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${sevBadge}`}
                        >
                          {inc.severity}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                          inc.status === "resolved"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {inc.status}
                      </span>
                    </div>
                    <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-white">
                      {inc.title}
                    </h3>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500">
                      <span>{inc.service}</span>
                      <span>{inc.sentryErrorCount} faults</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Detail Pane */}
        <section className="flex flex-col lg:col-span-8 xl:col-span-9">
          {detail ? (
            <IncidentDetail
              detail={detail}
              responderName={responderName}
              onUpdateStatus={(id, status, note) =>
                controller.onUpdateStatus(id, status, undefined, note)
              }
              onAddTimelineEvent={controller.onAddTimelineEvent}
              onAddActionItem={controller.onAddActionItem}
              onToggleActionItem={controller.onToggleActionItem}
              onScrapeRunbook={controller.onScrapeRunbook}
              onRecordSentryFault={controller.onRecordSentryFault}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-indigo-400">
                <Radio className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-white">
                Select an incident or seed the war room
              </h2>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                PulseDeck syncs incident timelines, Sentry fault telemetry, and
                Firecrawl runbook checklists in real time across every open tab.
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Seed Shipmas Demo War Room
              </button>
            </div>
          )}
        </section>
      </main>

      {modalOpen && (
        <NewIncidentModal
          defaultCommander={responderName}
          onClose={() => setModalOpen(false)}
          onCreate={controller.onCreateIncident}
        />
      )}
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
        highlight
          ? "border-rose-500/40 bg-rose-500/10"
          : "border-slate-800/80 bg-[#0d1322]/90"
      }`}
    >
      <div>
        <div className="text-[11px] text-slate-400">{label}</div>
        <div className="mt-0.5 font-mono text-lg font-bold text-white">
          {value}
        </div>
      </div>
      <div className="rounded-lg bg-slate-900/90 p-2">{icon}</div>
    </div>
  );
}

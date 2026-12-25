import { useState } from "react";
import {
  Activity,
  AlertOctagon,
  Bug,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Flame,
  Globe,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
  Users,
} from "lucide-react";
import { addWarRoomBreadcrumb, captureSimulatedFault } from "../lib/sentry";
import type {
  IncidentDetailData,
  IncidentStatus,
  TimelineKind,
} from "../lib/types";

interface Props {
  detail: IncidentDetailData;
  responderName: string;
  onUpdateStatus: (
    incidentId: string,
    status: IncidentStatus,
    note?: string
  ) => Promise<void>;
  onAddTimelineEvent: (incidentId: string, message: string) => Promise<void>;
  onAddActionItem: (
    incidentId: string,
    title: string,
    owner: string
  ) => Promise<void>;
  onToggleActionItem: (itemId: string) => Promise<void>;
  onScrapeRunbook: (
    incidentId: string,
    url: string
  ) => Promise<{ title: string; provider: string; stepsCount: number }>;
  onRecordSentryFault: (
    incidentId: string,
    errorTitle: string,
    eventId: string,
    component: string
  ) => Promise<void>;
}

const STATUSES: { value: IncidentStatus; label: string }[] = [
  { value: "investigating", label: "Investigating" },
  { value: "identified", label: "Identified" },
  { value: "monitoring", label: "Monitoring" },
  { value: "resolved", label: "Resolved" },
];

const EXAMPLE_RUNBOOKS = [
  {
    label: "Convex Debugging Docs",
    url: "https://docs.convex.dev/production/debugging",
  },
  {
    label: "Sentry React Docs",
    url: "https://docs.sentry.io/platforms/javascript/guides/react/",
  },
];

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

function kindBadge(kind: TimelineKind) {
  switch (kind) {
    case "sentry_alert":
      return {
        label: "Sentry",
        cls: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
      };
    case "firecrawl_ingest":
      return {
        label: "Firecrawl",
        cls: "bg-orange-500/15 text-orange-300 border-orange-500/30",
      };
    case "sla_escalation":
      return {
        label: "SLA Escalated",
        cls: "bg-rose-500/20 text-rose-300 border-rose-500/40",
      };
    case "status_change":
      return {
        label: "Status",
        cls: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
      };
    default:
      return {
        label: "Update",
        cls: "bg-slate-800 text-slate-300 border-slate-700",
      };
  }
}

export function IncidentDetail({
  detail,
  responderName,
  onUpdateStatus,
  onAddTimelineEvent,
  onAddActionItem,
  onToggleActionItem,
  onScrapeRunbook,
  onRecordSentryFault,
}: Props) {
  const { incident, timeline, actionItems, scrapedSources, activeResponders } =
    detail;

  const [updateText, setUpdateText] = useState("");
  const [newTaskText, setNewTaskText] = useState("");
  const [runbookUrl, setRunbookUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [scrapeFeedback, setScrapeFeedback] = useState<string | null>(null);
  const [faultBusy, setFaultBusy] = useState(false);

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateText.trim()) return;
    const msg = updateText.trim();
    setUpdateText("");
    addWarRoomBreadcrumb("timeline", `Posted update on ${incident.code}`);
    await onAddTimelineEvent(incident._id, msg);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const title = newTaskText.trim();
    setNewTaskText("");
    await onAddActionItem(incident._id, title, responderName);
  };

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runbookUrl.trim()) return;
    setScraping(true);
    setScrapeFeedback(null);
    try {
      const res = await onScrapeRunbook(incident._id, runbookUrl.trim());
      setScrapeFeedback(
        `Ingested "${res.title}" via ${res.provider} (+${res.stepsCount} steps)`
      );
      setRunbookUrl("");
    } catch (err) {
      setScrapeFeedback(
        err instanceof Error ? err.message : "Failed to scrape runbook URL"
      );
    } finally {
      setScraping(false);
    }
  };

  const handleSimulateSentryFault = async () => {
    setFaultBusy(true);
    try {
      const message = `TimeoutError: upstream ${incident.service} exceeded 3000ms budget`;
      const eventId = captureSimulatedFault({
        incidentCode: incident.code,
        service: incident.service,
        component: "WarRoomClient",
        message,
      });
      await onRecordSentryFault(
        incident._id,
        message,
        eventId,
        "WarRoomClient"
      );
    } finally {
      setFaultBusy(false);
    }
  };

  const sevStyles =
    incident.severity === "SEV-1"
      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
      : incident.severity === "SEV-2"
        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
        : "border-sky-500/40 bg-sky-500/15 text-sky-300";

  const doneCount = actionItems.filter((a) => a.done).length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-800/90 bg-[#0d1322] px-6 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-400">
                {incident.code}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${sevStyles}`}
              >
                {incident.severity}
              </span>
              <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {incident.service}
              </span>
              {incident.slaEscalated ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                  <ShieldAlert className="h-3 w-3" /> SLA Escalated
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" /> SLA {incident.slaMinutes}m
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-md border border-fuchsia-500/30 bg-fuchsia-500/10 px-2 py-0.5 font-mono text-[11px] text-fuchsia-300">
                <Bug className="h-3 w-3" /> {incident.sentryErrorCount} Sentry
                events
              </span>
            </div>

            <h2 className="text-lg font-semibold tracking-tight text-white">
              {incident.title}
            </h2>
            <p className="mt-1 text-sm text-slate-400">{incident.summary}</p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              disabled={faultBusy}
              onClick={handleSimulateSentryFault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/25 disabled:opacity-50"
            >
              <AlertOctagon className="h-3.5 w-3.5" />
              {faultBusy ? "Capturing..." : "Simulate Sentry Fault"}
            </button>

            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {activeResponders.length} live{" "}
                {activeResponders.length === 1 ? "responder" : "responders"}
              </span>
              {activeResponders.slice(0, 3).map((r) => (
                <span
                  key={r._id}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                >
                  {r.displayName}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Status Stepper */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            {STATUSES.map((st) => {
              const active = incident.status === st.value;
              return (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => {
                    if (!active) {
                      addWarRoomBreadcrumb(
                        "status",
                        `${incident.code} -> ${st.value}`
                      );
                      void onUpdateStatus(incident._id, st.value);
                    }
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? st.value === "resolved"
                        ? "bg-emerald-600 text-white shadow"
                        : "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500">
            Commander:{" "}
            <span className="font-medium text-slate-300">
              {incident.commander}
            </span>{" "}
            · Updated {formatRelativeTime(incident.updatedAt)}
          </div>
        </div>
      </div>

      {/* Main 2-column workspace */}
      <div className="grid flex-1 grid-cols-1 gap-0 overflow-y-auto lg:grid-cols-12">
        {/* Left: Realtime Timeline */}
        <div className="flex flex-col border-b border-slate-800/80 p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Activity className="h-3.5 w-3.5 text-indigo-400" />
              Live War Room Timeline ({timeline.length})
            </h3>
            <span className="font-mono text-[11px] text-emerald-400/90">
              ● synced via Convex
            </span>
          </div>

          <form onSubmit={handlePostUpdate} className="mb-4 flex gap-2">
            <input
              type="text"
              value={updateText}
              onChange={(e) => setUpdateText(e.target.value)}
              placeholder={`Post live update as ${responderName}...`}
              className="flex-1 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Send className="h-3.5 w-3.5" />
              Post
            </button>
          </form>

          <div className="space-y-3">
            {timeline.map((ev) => {
              const badge = kindBadge(ev.kind);
              return (
                <div
                  key={ev._id}
                  className="rounded-xl border border-slate-800/80 bg-[#0d1322]/90 p-3.5"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs font-medium text-slate-200">
                        {ev.author}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatRelativeTime(ev.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {ev.message}
                  </p>
                  {ev.metadata && (
                    <div className="mt-2 truncate font-mono text-[11px] text-slate-500">
                      {ev.metadata}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Firecrawl Runbooks + Action Items */}
        <div className="flex flex-col gap-5 p-5 lg:col-span-5">
          {/* Firecrawl Runbook Ingestor */}
          <section className="rounded-2xl border border-orange-500/25 bg-gradient-to-b from-orange-500/[0.06] to-transparent p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                Firecrawl Runbook Ingestor
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                convex/firecrawl.ts
              </span>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              Scrape any docs, status page, or postmortem URL into Markdown and
              auto-extract mitigation tasks.
            </p>

            <form onSubmit={handleScrape} className="flex gap-2">
              <input
                type="url"
                required
                value={runbookUrl}
                onChange={(e) => setRunbookUrl(e.target.value)}
                placeholder="https://docs.convex.dev/production/debugging"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 font-mono text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={scraping}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
              >
                {scraping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                Ingest
              </button>
            </form>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {EXAMPLE_RUNBOOKS.map((ex) => (
                <button
                  key={ex.url}
                  type="button"
                  onClick={() => setRunbookUrl(ex.url)}
                  className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-400 hover:border-orange-500/40 hover:text-orange-200"
                >
                  Try: {ex.label}
                </button>
              ))}
            </div>

            {scrapeFeedback && (
              <div className="mt-2.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-2.5 py-1.5 text-xs text-orange-200">
                {scrapeFeedback}
              </div>
            )}

            {scrapedSources.length > 0 && (
              <div className="mt-3 space-y-2">
                {scrapedSources.map((src) => (
                  <div
                    key={src._id}
                    className="rounded-xl border border-slate-800 bg-slate-950/80 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 hover:text-orange-300"
                      >
                        {src.title}
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        {src.provider}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-400">
                      {src.markdownExcerpt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Action Items Checklist */}
          <section className="rounded-2xl border border-slate-800 bg-[#0d1322]/90 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Mitigation Checklist
              </h3>
              <span className="font-mono text-xs text-slate-400">
                {doneCount}/{actionItems.length} done
              </span>
            </div>

            <form onSubmit={handleAddTask} className="mb-3 flex gap-2">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Add mitigation task..."
                className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            <div className="space-y-1.5">
              {actionItems.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">
                  No mitigation tasks yet. Add one or ingest a runbook above.
                </p>
              ) : (
                actionItems.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => void onToggleActionItem(item._id)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-slate-800/70 bg-slate-950/60 px-3 py-2 text-left transition hover:border-slate-700"
                  >
                    {item.done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs leading-snug ${
                          item.done
                            ? "text-slate-500 line-through"
                            : "text-slate-200"
                        }`}
                      >
                        {item.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                        <span>{item.owner}</span>
                        <span>·</span>
                        <span className="font-mono uppercase">
                          {item.source}
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

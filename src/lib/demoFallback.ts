import { useMemo, useState } from "react";
import type {
  ActionItemDoc,
  IncidentDetailData,
  IncidentItem,
  IncidentStatus,
  ScrapedSourceDoc,
  Severity,
  TimelineEventItem,
  WarRoomController,
  WarRoomMetrics,
} from "./types";

const now = Date.now();

const INITIAL_INCIDENTS: IncidentItem[] = [
  {
    _id: "preview_inc_1",
    code: "INC-201",
    title: "Checkout webhook latency spike on Shipmas promo traffic",
    summary:
      "P99 webhook verification latency jumped from 140ms to 4.8s after the 12:00 UTC flash drop. Edge retries are queuing up in Stripe webhook workers.",
    service: "checkout-api",
    severity: "SEV-1",
    status: "investigating",
    commander: "Jayeskumar M",
    sentryIssueUrl: "https://sentry.io/issues/",
    sentryErrorCount: 18,
    slaMinutes: 15,
    slaEscalated: false,
    createdAt: now - 18 * 60_000,
    updatedAt: now - 2 * 60_000,
  },
  {
    _id: "preview_inc_2",
    code: "INC-202",
    title: "Realtime presence WebSocket reconnect storm on EU-West edge",
    summary:
      "Clients behind corporate proxies experienced brief 3-second reconnect loops after TLS certificate rotation.",
    service: "edge-gateway",
    severity: "SEV-2",
    status: "monitoring",
    commander: "Priya R",
    sentryErrorCount: 4,
    slaMinutes: 45,
    slaEscalated: false,
    createdAt: now - 65 * 60_000,
    updatedAt: now - 14 * 60_000,
  },
  {
    _id: "preview_inc_3",
    code: "INC-203",
    title: "Release v2.14.0 search index warm-up lag",
    summary:
      "Full-text search returned partial results for 90 seconds during index backfill on release v2.14.0.",
    service: "search-indexer",
    severity: "SEV-3",
    status: "resolved",
    commander: "Jayeskumar M",
    sentryErrorCount: 1,
    slaMinutes: 60,
    slaEscalated: false,
    createdAt: now - 180 * 60_000,
    updatedAt: now - 120 * 60_000,
    resolvedAt: now - 120 * 60_000,
  },
];

const INITIAL_TIMELINE: TimelineEventItem[] = [
  {
    _id: "tl_1",
    incidentId: "preview_inc_1",
    author: "Jayeskumar M",
    kind: "update",
    message:
      "Isolated bottleneck to synchronous inventory lock inside webhook handler. Moving lock to Convex scheduled mutation.",
    createdAt: now - 2 * 60_000,
  },
  {
    _id: "tl_2",
    incidentId: "preview_inc_1",
    author: "Jayeskumar M",
    kind: "firecrawl_ingest",
    message:
      "Ingested Stripe Webhook Recovery Runbook via Firecrawl and extracted 3 mitigation steps.",
    metadata: "https://docs.stripe.com/webhooks/best-practices",
    createdAt: now - 9 * 60_000,
  },
  {
    _id: "tl_3",
    incidentId: "preview_inc_1",
    author: "Sentry Webhook",
    kind: "sentry_alert",
    message:
      "Spike detected: 18 TimeoutError exceptions in verifyStripeSignature (checkout-api).",
    metadata: "sentry_event_id=evt_9c21a4f0",
    createdAt: now - 16 * 60_000,
  },
  {
    _id: "tl_4",
    incidentId: "preview_inc_2",
    author: "Priya R",
    kind: "status_change",
    message:
      "Status -> MONITORING · Rolled back intermediate cert chain on eu-west-2 POPs; reconnect rate back to baseline.",
    createdAt: now - 14 * 60_000,
  },
];

const INITIAL_ACTIONS: ActionItemDoc[] = [
  {
    _id: "act_1",
    incidentId: "preview_inc_1",
    title:
      "Acknowledge webhook with 200 immediately and enqueue async Convex mutation",
    owner: "Jayeskumar M",
    done: true,
    source: "firecrawl",
    createdAt: now - 9 * 60_000,
  },
  {
    _id: "act_2",
    incidentId: "preview_inc_1",
    title: "Verify idempotency keys on replayed webhook deliveries",
    owner: "Jayeskumar M",
    done: false,
    source: "firecrawl",
    createdAt: now - 8 * 60_000,
  },
  {
    _id: "act_3",
    incidentId: "preview_inc_1",
    title: "Confirm Sentry TimeoutError rate drops below 0.1% for 10 minutes",
    owner: "On-Call SRE",
    done: false,
    source: "sentry",
    createdAt: now - 5 * 60_000,
  },
];

const INITIAL_SOURCES: ScrapedSourceDoc[] = [
  {
    _id: "src_1",
    incidentId: "preview_inc_1",
    url: "https://docs.stripe.com/webhooks/best-practices",
    title: "Stripe Webhooks Best Practices & Recovery Runbook",
    markdownExcerpt:
      "Quickly return a 2xx response before running complex business logic. Handle duplicate events idempotently by logging processed event IDs. Monitor retry queues and scale consumer concurrency during traffic bursts.",
    extractedSteps: [
      "Return HTTP 200 immediately before heavy DB work",
      "Enforce event-ID idempotency on retry deliveries",
      "Drain dead-letter queue after latency normalizes",
    ],
    provider: "firecrawl",
    scrapedAt: now - 9 * 60_000,
  },
];

export function usePreviewWarRoom(): WarRoomController {
  const [incidents, setIncidents] = useState<IncidentItem[]>(INITIAL_INCIDENTS);
  const [timeline, setTimeline] = useState<TimelineEventItem[]>(INITIAL_TIMELINE);
  const [actions, setActions] = useState<ActionItemDoc[]>(INITIAL_ACTIONS);
  const [sources, setSources] = useState<ScrapedSourceDoc[]>(INITIAL_SOURCES);
  const [selectedId, setSelectedId] = useState<string | null>(
    INITIAL_INCIDENTS[0]._id
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "">("");
  const [severityFilter, setSeverityFilter] = useState<Severity | "">("");
  const [responderName, setResponderName] = useState("Jayeskumar M");

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (statusFilter && inc.status !== statusFilter) return false;
      if (severityFilter && inc.severity !== severityFilter) return false;
      if (
        q &&
        !inc.title.toLowerCase().includes(q) &&
        !inc.service.toLowerCase().includes(q) &&
        !inc.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [incidents, search, statusFilter, severityFilter]);

  const metrics: WarRoomMetrics = useMemo(() => {
    let activeCount = 0;
    let sev1Active = 0;
    let resolvedCount = 0;
    let totalSentryErrors = 0;
    for (const inc of incidents) {
      totalSentryErrors += inc.sentryErrorCount;
      if (inc.status === "resolved") resolvedCount += 1;
      else {
        activeCount += 1;
        if (inc.severity === "SEV-1") sev1Active += 1;
      }
    }
    return {
      totalIncidents: incidents.length,
      activeCount,
      sev1Active,
      resolvedCount,
      totalSentryErrors,
      runbooksIngested: sources.length,
    };
  }, [incidents, sources]);

  const detail: IncidentDetailData | null = useMemo(() => {
    if (!selectedId) return null;
    const inc = incidents.find((i) => i._id === selectedId);
    if (!inc) return null;
    return {
      incident: inc,
      timeline: timeline
        .filter((t) => t.incidentId === selectedId)
        .sort((a, b) => b.createdAt - a.createdAt),
      actionItems: actions.filter((a) => a.incidentId === selectedId),
      scrapedSources: sources
        .filter((s) => s.incidentId === selectedId)
        .sort((a, b) => b.scrapedAt - a.scrapedAt),
      activeResponders: [
        {
          _id: "p_self",
          incidentId: selectedId,
          sessionId: "local",
          displayName: responderName,
          role: "Commander",
          lastSeenAt: Date.now(),
        },
      ],
    };
  }, [selectedId, incidents, timeline, actions, sources, responderName]);

  return {
    mode: "preview",
    incidents: filteredIncidents,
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
    onSeedDemo: async () => {
      setIncidents(INITIAL_INCIDENTS);
      setTimeline(INITIAL_TIMELINE);
      setActions(INITIAL_ACTIONS);
      setSources(INITIAL_SOURCES);
      setSelectedId(INITIAL_INCIDENTS[0]._id);
    },
    onCreateIncident: async (input) => {
      const ts = Date.now();
      const id = `preview_inc_${ts}`;
      const code = `INC-${201 + incidents.length}`;
      const next: IncidentItem = {
        _id: id,
        code,
        title: input.title,
        summary: input.summary,
        service: input.service,
        severity: input.severity,
        status: "investigating",
        commander: input.commander || responderName,
        sentryIssueUrl: input.sentryIssueUrl || undefined,
        sentryErrorCount: 0,
        slaMinutes: input.slaMinutes,
        slaEscalated: false,
        createdAt: ts,
        updatedAt: ts,
      };
      setIncidents((prev) => [next, ...prev]);
      setTimeline((prev) => [
        {
          _id: `tl_${ts}`,
          incidentId: id,
          author: input.commander || responderName,
          kind: "status_change",
          message: `Opened ${code} (${input.severity}) on ${input.service}. SLA escalation scheduled in ${input.slaMinutes}m.`,
          createdAt: ts,
        },
        ...prev,
      ]);
      setSelectedId(id);
    },
    onUpdateStatus: async (incidentId, status, severity, note) => {
      const ts = Date.now();
      setIncidents((prev) =>
        prev.map((inc) =>
          inc._id === incidentId
            ? {
                ...inc,
                status,
                severity: severity ?? inc.severity,
                updatedAt: ts,
                resolvedAt: status === "resolved" ? ts : undefined,
              }
            : inc
        )
      );
      setTimeline((prev) => [
        {
          _id: `tl_${ts}`,
          incidentId,
          author: responderName,
          kind: "status_change",
          message: `Status -> ${status.toUpperCase()}${note ? ` · ${note}` : ""}`,
          createdAt: ts,
        },
        ...prev,
      ]);
    },
    onAddTimelineEvent: async (incidentId, message) => {
      const ts = Date.now();
      setTimeline((prev) => [
        {
          _id: `tl_${ts}`,
          incidentId,
          author: responderName,
          kind: "update",
          message,
          createdAt: ts,
        },
        ...prev,
      ]);
    },
    onAddActionItem: async (incidentId, title, owner) => {
      const ts = Date.now();
      setActions((prev) => [
        ...prev,
        {
          _id: `act_${ts}`,
          incidentId,
          title,
          owner: owner || responderName,
          done: false,
          source: "manual",
          createdAt: ts,
        },
      ]);
    },
    onToggleActionItem: async (itemId) => {
      setActions((prev) =>
        prev.map((a) => (a._id === itemId ? { ...a, done: !a.done } : a))
      );
    },
    onScrapeRunbook: async (incidentId, url) => {
      const ts = Date.now();
      const parsed = new URL(url);
      const title = `Runbook from ${parsed.hostname}`;
      const steps = [
        `Verify service health metrics referenced in ${parsed.hostname}`,
        "Confirm rollback commit hash and feature-flag state",
      ];
      setSources((prev) => [
        {
          _id: `src_${ts}`,
          incidentId,
          url,
          title,
          markdownExcerpt:
            "Preview mode simulation: configure VITE_CONVEX_URL and FIRECRAWL_API_KEY to run the live Convex Firecrawl action against this URL.",
          extractedSteps: steps,
          provider: "firecrawl",
          scrapedAt: ts,
        },
        ...prev,
      ]);
      setTimeline((prev) => [
        {
          _id: `tl_${ts}`,
          incidentId,
          author: responderName,
          kind: "firecrawl_ingest",
          message: `Ingested "${title}" (preview mode — live Firecrawl runs inside convex/firecrawl.ts).`,
          metadata: url,
          createdAt: ts,
        },
        ...prev,
      ]);
      return { title, provider: "firecrawl", stepsCount: steps.length };
    },
    onRecordSentryFault: async (incidentId, errorTitle, eventId, component) => {
      const ts = Date.now();
      setIncidents((prev) =>
        prev.map((inc) =>
          inc._id === incidentId
            ? {
                ...inc,
                sentryErrorCount: inc.sentryErrorCount + 1,
                updatedAt: ts,
              }
            : inc
        )
      );
      setTimeline((prev) => [
        {
          _id: `tl_${ts}`,
          incidentId,
          author: "Sentry SDK",
          kind: "sentry_alert",
          message: `Captured client fault in ${component}: ${errorTitle}`,
          metadata: `sentry_event_id=${eventId}`,
          createdAt: ts,
        },
        ...prev,
      ]);
      setActions((prev) => [
        ...prev,
        {
          _id: `act_${ts}`,
          incidentId,
          title: `Triage Sentry fault in ${component}: ${errorTitle}`,
          owner: responderName,
          done: false,
          source: "sentry",
          createdAt: ts,
        },
      ]);
    },
  };
}

export type Severity = "SEV-1" | "SEV-2" | "SEV-3";
export type IncidentStatus =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved";
export type TimelineKind =
  | "update"
  | "status_change"
  | "sentry_alert"
  | "firecrawl_ingest"
  | "sla_escalation";

export interface IncidentItem {
  _id: string;
  code: string;
  title: string;
  summary: string;
  service: string;
  severity: Severity;
  status: IncidentStatus;
  commander: string;
  sentryIssueUrl?: string;
  sentryErrorCount: number;
  slaMinutes: number;
  slaEscalated: boolean;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
}

export interface TimelineEventItem {
  _id: string;
  incidentId: string;
  author: string;
  kind: TimelineKind;
  message: string;
  metadata?: string;
  createdAt: number;
}

export interface ActionItemDoc {
  _id: string;
  incidentId: string;
  title: string;
  owner: string;
  done: boolean;
  source: "manual" | "firecrawl" | "sentry";
  createdAt: number;
}

export interface ScrapedSourceDoc {
  _id: string;
  incidentId: string;
  url: string;
  title: string;
  markdownExcerpt: string;
  extractedSteps: string[];
  provider: "firecrawl" | "fallback";
  scrapedAt: number;
}

export interface PresenceDoc {
  _id: string;
  incidentId: string;
  sessionId: string;
  displayName: string;
  role: string;
  lastSeenAt: number;
}

export interface IncidentDetailData {
  incident: IncidentItem;
  timeline: TimelineEventItem[];
  actionItems: ActionItemDoc[];
  scrapedSources: ScrapedSourceDoc[];
  activeResponders: PresenceDoc[];
}

export interface WarRoomMetrics {
  totalIncidents: number;
  activeCount: number;
  sev1Active: number;
  resolvedCount: number;
  totalSentryErrors: number;
  runbooksIngested: number;
}

export interface WarRoomController {
  mode: "live" | "preview";
  incidents: IncidentItem[] | undefined;
  metrics: WarRoomMetrics | undefined;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  detail: IncidentDetailData | null | undefined;
  search: string;
  setSearch: (val: string) => void;
  statusFilter: IncidentStatus | "";
  setStatusFilter: (val: IncidentStatus | "") => void;
  severityFilter: Severity | "";
  setSeverityFilter: (val: Severity | "") => void;
  responderName: string;
  setResponderName: (val: string) => void;
  onSeedDemo: () => Promise<void>;
  onCreateIncident: (input: {
    title: string;
    summary: string;
    service: string;
    severity: Severity;
    commander: string;
    slaMinutes: number;
    sentryIssueUrl?: string;
  }) => Promise<void>;
  onUpdateStatus: (
    incidentId: string,
    status: IncidentStatus,
    severity?: Severity,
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

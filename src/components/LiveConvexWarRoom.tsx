import { useEffect, useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type {
  IncidentStatus,
  Severity,
  WarRoomController,
} from "../lib/types";
import { WarRoomShell } from "./WarRoomShell";

export function LiveConvexWarRoom() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "">("");
  const [severityFilter, setSeverityFilter] = useState<Severity | "">("");
  const [responderName, setResponderName] = useState("Jayeskumar M");
  const sessionId = useMemo(
    () => `sess_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  const incidents = useQuery(api.incidents.list, {
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    severity: severityFilter || undefined,
  });

  const metrics = useQuery(api.incidents.metrics, {});

  // Auto-select first incident when list loads
  useEffect(() => {
    if (!selectedId && incidents && incidents.length > 0) {
      setSelectedId(incidents[0]._id);
    }
  }, [incidents, selectedId]);

  const detail = useQuery(
    api.incidents.getDetail,
    selectedId ? { incidentId: selectedId as Id<"incidents"> } : "skip"
  );

  const seedDemo = useMutation(api.incidents.seedDemoData);
  const createIncident = useMutation(api.incidents.create);
  const updateStatus = useMutation(api.incidents.updateStatus);
  const addTimelineEvent = useMutation(api.incidents.addTimelineEvent);
  const addActionItem = useMutation(api.incidents.addActionItem);
  const toggleActionItem = useMutation(api.incidents.toggleActionItem);
  const heartbeatPresence = useMutation(api.incidents.heartbeatPresence);
  const recordSentryFault = useMutation(api.incidents.recordSentryFault);
  const scrapeRunbook = useAction(api.firecrawl.scrapeRunbook);

  // Live presence heartbeat every 25s
  useEffect(() => {
    if (!selectedId) return;
    const ping = () => {
      void heartbeatPresence({
        incidentId: selectedId as Id<"incidents">,
        sessionId,
        displayName: responderName.trim() || "Responder",
        role: "Responder",
      });
    };
    ping();
    const timer = window.setInterval(ping, 25_000);
    return () => window.clearInterval(timer);
  }, [selectedId, sessionId, responderName, heartbeatPresence]);

  const controller: WarRoomController = {
    mode: "live",
    incidents,
    metrics,
    selectedId,
    setSelectedId,
    detail: detail ?? null,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    severityFilter,
    setSeverityFilter,
    responderName,
    setResponderName,
    onSeedDemo: async () => {
      await seedDemo({});
    },
    onCreateIncident: async (input) => {
      const id = await createIncident(input);
      setSelectedId(id);
    },
    onUpdateStatus: async (incidentId, status, severity, note) => {
      await updateStatus({
        incidentId: incidentId as Id<"incidents">,
        status,
        severity,
        author: responderName,
        note,
      });
    },
    onAddTimelineEvent: async (incidentId, message) => {
      await addTimelineEvent({
        incidentId: incidentId as Id<"incidents">,
        author: responderName,
        message,
      });
    },
    onAddActionItem: async (incidentId, title, owner) => {
      await addActionItem({
        incidentId: incidentId as Id<"incidents">,
        title,
        owner,
      });
    },
    onToggleActionItem: async (itemId) => {
      await toggleActionItem({
        itemId: itemId as Id<"actionItems">,
        author: responderName,
      });
    },
    onScrapeRunbook: async (incidentId, url) => {
      return await scrapeRunbook({
        incidentId: incidentId as Id<"incidents">,
        url,
        author: responderName,
      });
    },
    onRecordSentryFault: async (incidentId, errorTitle, eventId, component) => {
      await recordSentryFault({
        incidentId: incidentId as Id<"incidents">,
        author: responderName,
        errorTitle,
        eventId,
        component,
      });
    },
  };

  return <WarRoomShell controller={controller} />;
}

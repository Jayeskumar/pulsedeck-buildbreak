import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { severityValidator, statusValidator } from "./schema";

export const list = query({
  args: {
    status: v.optional(statusValidator),
    severity: v.optional(severityValidator),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const trimmedSearch = args.search?.trim();
    if (trimmedSearch && trimmedSearch.length > 0) {
      const results = await ctx.db
        .query("incidents")
        .withSearchIndex("search_incidents", (q) => {
          let builder = q.search("title", trimmedSearch);
          if (args.status) builder = builder.eq("status", args.status);
          if (args.severity) builder = builder.eq("severity", args.severity);
          return builder;
        })
        .take(50);
      return results;
    }

    if (args.status) {
      const byStatus = await ctx.db
        .query("incidents")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .take(50);
      return args.severity
        ? byStatus.filter((i) => i.severity === args.severity)
        : byStatus;
    }

    if (args.severity) {
      return await ctx.db
        .query("incidents")
        .withIndex("by_severity", (q) => q.eq("severity", args.severity!))
        .order("desc")
        .take(50);
    }

    return await ctx.db
      .query("incidents")
      .withIndex("by_updated")
      .order("desc")
      .take(50);
  },
});

export const metrics = query({
  args: {},
  handler: async (ctx) => {
    const [incidents, sources] = await Promise.all([
      ctx.db.query("incidents").collect(),
      ctx.db.query("scrapedSources").collect(),
    ]);

    let activeCount = 0;
    let sev1Active = 0;
    let resolvedCount = 0;
    let totalSentryErrors = 0;

    for (const inc of incidents) {
      totalSentryErrors += inc.sentryErrorCount;
      if (inc.status === "resolved") {
        resolvedCount += 1;
      } else {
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
  },
});

export const getDetail = query({
  args: { incidentId: v.id("incidents") },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    if (!incident) return null;

    const now = Date.now();
    const [timeline, actionItems, scrapedSources, presenceRows] =
      await Promise.all([
        ctx.db
          .query("timelineEvents")
          .withIndex("by_incident", (q) => q.eq("incidentId", args.incidentId))
          .order("desc")
          .take(100),
        ctx.db
          .query("actionItems")
          .withIndex("by_incident", (q) => q.eq("incidentId", args.incidentId))
          .collect(),
        ctx.db
          .query("scrapedSources")
          .withIndex("by_incident", (q) => q.eq("incidentId", args.incidentId))
          .order("desc")
          .take(20),
        ctx.db
          .query("presence")
          .withIndex("by_incident", (q) => q.eq("incidentId", args.incidentId))
          .collect(),
      ]);

    const activeResponders = presenceRows.filter(
      (p) => now - p.lastSeenAt < 90_000
    );

    return {
      incident,
      timeline,
      actionItems,
      scrapedSources,
      activeResponders,
    };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    summary: v.string(),
    service: v.string(),
    severity: severityValidator,
    commander: v.string(),
    slaMinutes: v.optional(v.number()),
    sentryIssueUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db.query("incidents").collect();
    const code = `INC-${201 + existing.length}`;
    const slaMinutes = args.slaMinutes ?? (args.severity === "SEV-1" ? 15 : 45);

    const incidentId = await ctx.db.insert("incidents", {
      code,
      title: args.title.trim(),
      summary: args.summary.trim(),
      service: args.service.trim(),
      severity: args.severity,
      status: "investigating",
      commander: args.commander.trim() || "On-Call Engineer",
      sentryIssueUrl: args.sentryIssueUrl?.trim() || undefined,
      sentryErrorCount: 0,
      slaMinutes,
      slaEscalated: false,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId,
      author: args.commander.trim() || "On-Call Engineer",
      kind: "status_change",
      message: `Opened ${code} (${args.severity}) on ${args.service}. SLA escalation scheduled in ${slaMinutes}m.`,
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      slaMinutes * 60 * 1000,
      internal.incidents.checkSlaEscalation,
      { incidentId }
    );

    return incidentId;
  },
});

export const updateStatus = mutation({
  args: {
    incidentId: v.id("incidents"),
    status: statusValidator,
    severity: v.optional(severityValidator),
    author: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    if (!incident) throw new Error("Incident not found");

    const now = Date.now();
    const nextSeverity = args.severity ?? incident.severity;
    await ctx.db.patch(args.incidentId, {
      status: args.status,
      severity: nextSeverity,
      updatedAt: now,
      resolvedAt: args.status === "resolved" ? now : undefined,
    });

    const parts = [`Status -> ${args.status.toUpperCase()}`];
    if (nextSeverity !== incident.severity) {
      parts.push(`Severity -> ${nextSeverity}`);
    }
    if (args.note?.trim()) {
      parts.push(args.note.trim());
    }

    await ctx.db.insert("timelineEvents", {
      incidentId: args.incidentId,
      author: args.author.trim() || "Responder",
      kind: "status_change",
      message: parts.join(" · "),
      createdAt: now,
    });
  },
});

export const addTimelineEvent = mutation({
  args: {
    incidentId: v.id("incidents"),
    author: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("timelineEvents", {
      incidentId: args.incidentId,
      author: args.author.trim() || "Responder",
      kind: "update",
      message: args.message.trim(),
      createdAt: now,
    });
    await ctx.db.patch(args.incidentId, { updatedAt: now });
  },
});

export const addActionItem = mutation({
  args: {
    incidentId: v.id("incidents"),
    title: v.string(),
    owner: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("actionItems", {
      incidentId: args.incidentId,
      title: args.title.trim(),
      owner: args.owner.trim() || "Unassigned",
      done: false,
      source: "manual",
      createdAt: now,
    });
    await ctx.db.patch(args.incidentId, { updatedAt: now });
  },
});

export const toggleActionItem = mutation({
  args: {
    itemId: v.id("actionItems"),
    author: v.string(),
  },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Action item not found");

    const nextDone = !item.done;
    const now = Date.now();
    await ctx.db.patch(args.itemId, { done: nextDone });
    await ctx.db.patch(item.incidentId, { updatedAt: now });
    await ctx.db.insert("timelineEvents", {
      incidentId: item.incidentId,
      author: args.author.trim() || "Responder",
      kind: "update",
      message: `${nextDone ? "Completed" : "Reopened"} action item: "${item.title}"`,
      createdAt: now,
    });
  },
});

export const heartbeatPresence = mutation({
  args: {
    incidentId: v.id("incidents"),
    sessionId: v.string(),
    displayName: v.string(),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_session", (q) =>
        q.eq("sessionId", args.sessionId).eq("incidentId", args.incidentId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        displayName: args.displayName,
        role: args.role,
        lastSeenAt: now,
      });
    } else {
      await ctx.db.insert("presence", {
        incidentId: args.incidentId,
        sessionId: args.sessionId,
        displayName: args.displayName,
        role: args.role,
        lastSeenAt: now,
      });
    }
  },
});

export const recordSentryFault = mutation({
  args: {
    incidentId: v.id("incidents"),
    author: v.string(),
    errorTitle: v.string(),
    eventId: v.optional(v.string()),
    component: v.string(),
  },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    if (!incident) throw new Error("Incident not found");

    const now = Date.now();
    await ctx.db.patch(args.incidentId, {
      sentryErrorCount: incident.sentryErrorCount + 1,
      updatedAt: now,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: args.incidentId,
      author: args.author || "Sentry SDK",
      kind: "sentry_alert",
      message: `Captured client fault in ${args.component}: ${args.errorTitle}`,
      metadata: args.eventId ? `sentry_event_id=${args.eventId}` : "sentry_local_capture",
      createdAt: now,
    });

    await ctx.db.insert("actionItems", {
      incidentId: args.incidentId,
      title: `Triage Sentry fault in ${args.component}: ${args.errorTitle}`,
      owner: incident.commander,
      done: false,
      source: "sentry",
      createdAt: now,
    });
  },
});

export const checkSlaEscalation = internalMutation({
  args: { incidentId: v.id("incidents") },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    if (!incident) return;
    if (incident.status !== "investigating" || incident.slaEscalated) return;

    const now = Date.now();
    await ctx.db.patch(args.incidentId, {
      slaEscalated: true,
      updatedAt: now,
    });
    await ctx.db.insert("timelineEvents", {
      incidentId: args.incidentId,
      author: "Convex Scheduler",
      kind: "sla_escalation",
      message: `SLA threshold (${incident.slaMinutes}m) breached while still INVESTIGATING. Escalated to backup commander.`,
      createdAt: now,
    });
  },
});

export const ingestSentryWebhook = internalMutation({
  args: {
    title: v.string(),
    culprit: v.string(),
    level: v.string(),
    issueUrl: v.optional(v.string()),
    project: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db.query("incidents").collect();
    const code = `INC-${201 + existing.length}`;
    const severity =
      args.level === "fatal"
        ? "SEV-1"
        : args.level === "error"
          ? "SEV-2"
          : "SEV-3";

    const incidentId = await ctx.db.insert("incidents", {
      code,
      title: args.title,
      summary: `Auto-ingested from Sentry webhook (${args.culprit})`,
      service: args.project,
      severity,
      status: "investigating",
      commander: "Sentry Auto-Triage",
      sentryIssueUrl: args.issueUrl,
      sentryErrorCount: 1,
      slaMinutes: severity === "SEV-1" ? 15 : 45,
      slaEscalated: false,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId,
      author: "Sentry Webhook",
      kind: "sentry_alert",
      message: `Webhook received for ${args.project}: ${args.title} (${args.culprit})`,
      metadata: args.issueUrl,
      createdAt: now,
    });

    return incidentId;
  },
});

export const cleanupStalePresence = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 5 * 60 * 1000;
    const all = await ctx.db.query("presence").collect();
    for (const row of all) {
      if (row.lastSeenAt < cutoff) {
        await ctx.db.delete(row._id);
      }
    }
  },
});

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("incidents").first();
    if (existing) {
      return { seeded: false, message: "War room already has incidents." };
    }

    const now = Date.now();

    const inc1 = await ctx.db.insert("incidents", {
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
      createdAt: now - 18 * 60 * 1000,
      updatedAt: now - 2 * 60 * 1000,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: inc1,
      author: "Sentry Webhook",
      kind: "sentry_alert",
      message:
        "Spike detected: 18 TimeoutError exceptions in verifyStripeSignature (checkout-api).",
      metadata: "sentry_event_id=evt_9c21a4f0",
      createdAt: now - 16 * 60 * 1000,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: inc1,
      author: "Jayeskumar M",
      kind: "firecrawl_ingest",
      message:
        "Ingested Stripe Webhook Recovery Runbook via Firecrawl and extracted 3 mitigation steps.",
      metadata: "https://docs.stripe.com/webhooks/best-practices",
      createdAt: now - 9 * 60 * 1000,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: inc1,
      author: "Jayeskumar M",
      kind: "update",
      message:
        "Isolated bottleneck to synchronous inventory lock inside webhook handler. Moving lock to Convex scheduled mutation.",
      createdAt: now - 2 * 60 * 1000,
    });

    await ctx.db.insert("actionItems", {
      incidentId: inc1,
      title: "Acknowledge webhook with 200 immediately and enqueue async Convex mutation",
      owner: "Jayeskumar M",
      done: true,
      source: "firecrawl",
      createdAt: now - 9 * 60 * 1000,
    });
    await ctx.db.insert("actionItems", {
      incidentId: inc1,
      title: "Verify idempotency keys on replayed webhook deliveries",
      owner: "Jayeskumar M",
      done: false,
      source: "firecrawl",
      createdAt: now - 8 * 60 * 1000,
    });
    await ctx.db.insert("actionItems", {
      incidentId: inc1,
      title: "Confirm Sentry TimeoutError rate drops below 0.1% for 10 minutes",
      owner: "On-Call SRE",
      done: false,
      source: "sentry",
      createdAt: now - 5 * 60 * 1000,
    });

    await ctx.db.insert("scrapedSources", {
      incidentId: inc1,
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
      scrapedAt: now - 9 * 60 * 1000,
    });

    const inc2 = await ctx.db.insert("incidents", {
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
      createdAt: now - 65 * 60 * 1000,
      updatedAt: now - 14 * 60 * 1000,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: inc2,
      author: "Priya R",
      kind: "status_change",
      message:
        "Status -> MONITORING · Rolled back intermediate cert chain on eu-west-2 POPs; reconnect rate back to baseline.",
      createdAt: now - 14 * 60 * 1000,
    });

    await ctx.db.insert("actionItems", {
      incidentId: inc2,
      title: "Watch EU-West WebSocket disconnect metrics for 30m",
      owner: "Priya R",
      done: false,
      source: "manual",
      createdAt: now - 14 * 60 * 1000,
    });

    const inc3 = await ctx.db.insert("incidents", {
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
      createdAt: now - 3 * 60 * 60 * 1000,
      updatedAt: now - 2 * 60 * 60 * 1000,
      resolvedAt: now - 2 * 60 * 60 * 1000,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: inc3,
      author: "Jayeskumar M",
      kind: "status_change",
      message: "Status -> RESOLVED · Index backfill finished 100%; search P95 at 18ms.",
      createdAt: now - 2 * 60 * 60 * 1000,
    });

    return { seeded: true, incidentIds: [inc1, inc2, inc3] };
  },
});

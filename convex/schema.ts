import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const severityValidator = v.union(
  v.literal("SEV-1"),
  v.literal("SEV-2"),
  v.literal("SEV-3")
);

export const statusValidator = v.union(
  v.literal("investigating"),
  v.literal("identified"),
  v.literal("monitoring"),
  v.literal("resolved")
);

export const timelineKindValidator = v.union(
  v.literal("update"),
  v.literal("status_change"),
  v.literal("sentry_alert"),
  v.literal("firecrawl_ingest"),
  v.literal("sla_escalation")
);

export default defineSchema({
  incidents: defineTable({
    code: v.string(),
    title: v.string(),
    summary: v.string(),
    service: v.string(),
    severity: severityValidator,
    status: statusValidator,
    commander: v.string(),
    sentryIssueUrl: v.optional(v.string()),
    sentryErrorCount: v.number(),
    slaMinutes: v.number(),
    slaEscalated: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_status", ["status", "updatedAt"])
    .index("by_severity", ["severity", "updatedAt"])
    .index("by_updated", ["updatedAt"])
    .searchIndex("search_incidents", {
      searchField: "title",
      filterFields: ["status", "severity"],
    }),

  timelineEvents: defineTable({
    incidentId: v.id("incidents"),
    author: v.string(),
    kind: timelineKindValidator,
    message: v.string(),
    metadata: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_incident", ["incidentId", "createdAt"]),

  actionItems: defineTable({
    incidentId: v.id("incidents"),
    title: v.string(),
    owner: v.string(),
    done: v.boolean(),
    source: v.union(
      v.literal("manual"),
      v.literal("firecrawl"),
      v.literal("sentry")
    ),
    createdAt: v.number(),
  }).index("by_incident", ["incidentId", "done"]),

  scrapedSources: defineTable({
    incidentId: v.id("incidents"),
    url: v.string(),
    title: v.string(),
    markdownExcerpt: v.string(),
    extractedSteps: v.array(v.string()),
    provider: v.union(v.literal("firecrawl"), v.literal("fallback")),
    scrapedAt: v.number(),
  }).index("by_incident", ["incidentId", "scrapedAt"]),

  presence: defineTable({
    incidentId: v.id("incidents"),
    sessionId: v.string(),
    displayName: v.string(),
    role: v.string(),
    lastSeenAt: v.number(),
  })
    .index("by_incident", ["incidentId", "lastSeenAt"])
    .index("by_session", ["sessionId", "incidentId"]),
});

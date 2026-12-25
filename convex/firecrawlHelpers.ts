import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

export const saveScrapedSource = internalMutation({
  args: {
    incidentId: v.id("incidents"),
    url: v.string(),
    title: v.string(),
    markdownExcerpt: v.string(),
    extractedSteps: v.array(v.string()),
    provider: v.union(v.literal("firecrawl"), v.literal("fallback")),
    author: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const sourceId = await ctx.db.insert("scrapedSources", {
      incidentId: args.incidentId,
      url: args.url,
      title: args.title,
      markdownExcerpt: args.markdownExcerpt,
      extractedSteps: args.extractedSteps,
      provider: args.provider,
      scrapedAt: now,
    });

    await ctx.db.insert("timelineEvents", {
      incidentId: args.incidentId,
      author: args.author || "Firecrawl Agent",
      kind: "firecrawl_ingest",
      message: `Ingested "${args.title}" via ${args.provider === "firecrawl" ? "Firecrawl API" : "HTTP fallback"} (${args.extractedSteps.length} checklist steps extracted).`,
      metadata: args.url,
      createdAt: now,
    });

    for (const step of args.extractedSteps.slice(0, 3)) {
      await ctx.db.insert("actionItems", {
        incidentId: args.incidentId,
        title: step,
        owner: args.author || "On-Call",
        done: false,
        source: "firecrawl",
        createdAt: now,
      });
    }

    await ctx.db.patch(args.incidentId, { updatedAt: now });
    return sourceId;
  },
});

import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

http.route({
  path: "/api/health",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(
      JSON.stringify({
        ok: true,
        service: "PulseDeck",
        event: "Convex Build Break Week 2",
        partners: ["convex", "firecrawl", "sentry"],
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }),
});

http.route({
  path: "/api/sentry-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const expectedSecret = process.env.SENTRY_WEBHOOK_SECRET;
    if (expectedSecret) {
      const provided = request.headers.get("x-pulsedeck-secret");
      if (provided !== expectedSecret) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const data =
      typeof payload.data === "object" && payload.data !== null
        ? (payload.data as Record<string, unknown>)
        : payload;
    const issue =
      typeof data.issue === "object" && data.issue !== null
        ? (data.issue as Record<string, unknown>)
        : data;

    const title =
      typeof issue.title === "string" && issue.title.trim()
        ? issue.title.trim()
        : "Unhandled Sentry Alert";
    const culprit =
      typeof issue.culprit === "string" && issue.culprit.trim()
        ? issue.culprit.trim()
        : "unknown-module";
    const level =
      typeof issue.level === "string" ? issue.level.toLowerCase() : "error";
    const issueUrl =
      typeof issue.permalink === "string"
        ? issue.permalink
        : typeof payload.url === "string"
          ? payload.url
          : undefined;
    const projectObj =
      typeof issue.project === "object" && issue.project !== null
        ? (issue.project as Record<string, unknown>)
        : null;
    const project =
      typeof projectObj?.slug === "string"
        ? projectObj.slug
        : typeof payload.project === "string"
          ? payload.project
          : "production-web";

    const incidentId = await ctx.runMutation(
      internal.incidents.ingestSentryWebhook,
      {
        title,
        culprit,
        level,
        issueUrl,
        project,
      }
    );

    return new Response(
      JSON.stringify({ ok: true, incidentId }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }),
});

export default http;

"use node";

import FirecrawlApp from "@mendable/firecrawl-js";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";

function extractChecklistSteps(markdown: string): string[] {
  const lines = markdown
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candidates: string[] = [];
  for (const line of lines) {
    if (/^[-*+]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const cleaned = line
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/\*\*/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
      if (cleaned.length >= 16 && cleaned.length <= 140) {
        candidates.push(cleaned);
      }
    }
    if (candidates.length >= 5) break;
  }

  if (candidates.length === 0) {
    for (const line of lines) {
      if (/^#{1,3}\s+/.test(line)) {
        const heading = line.replace(/^#{1,3}\s+/, "").trim();
        if (heading.length >= 8 && heading.length <= 100) {
          candidates.push(`Review runbook section: ${heading}`);
        }
      }
      if (candidates.length >= 3) break;
    }
  }

  return candidates.length > 0
    ? candidates
    : ["Review ingested runbook and verify mitigation steps"];
}

export const scrapeRunbook = action({
  args: {
    incidentId: v.id("incidents"),
    url: v.string(),
    author: v.string(),
  },
  handler: async (ctx, args) => {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(args.url.trim());
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        throw new Error("Only http/https URLs are allowed");
      }
    } catch {
      throw new Error("Please enter a valid http(s) URL to scrape.");
    }

    const apiKey = process.env.FIRECRAWL_API_KEY;
    let title = parsedUrl.hostname;
    let markdown = "";
    let provider: "firecrawl" | "fallback" = "fallback";

    if (apiKey) {
      const app = new FirecrawlApp({ apiKey });
      const response = await app.scrapeUrl(parsedUrl.toString(), {
        formats: ["markdown"],
      });

      if (!response.success) {
        throw new Error(
          `Firecrawl scrape failed: ${response.error ?? "unknown error"}`
        );
      }

      title =
        (typeof response.metadata?.title === "string" &&
          response.metadata.title.trim()) ||
        parsedUrl.hostname;
      markdown = response.markdown ?? "";
      provider = "firecrawl";
    } else {
      const res = await fetch(parsedUrl.toString(), {
        headers: { "User-Agent": "PulseDeck-BuildBreak/1.0" },
      });
      const html = await res.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch?.[1]) title = titleMatch[1].trim();
      markdown = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      provider = "fallback";
    }

    const excerpt =
      markdown.slice(0, 650).trim() ||
      "Page fetched with no extractable text body.";
    const extractedSteps = extractChecklistSteps(markdown);

    await ctx.runMutation(internal.firecrawlHelpers.saveScrapedSource, {
      incidentId: args.incidentId,
      url: parsedUrl.toString(),
      title,
      markdownExcerpt: excerpt,
      extractedSteps,
      provider,
      author: args.author,
    });

    return {
      title,
      provider,
      stepsCount: extractedSteps.length,
    };
  },
});

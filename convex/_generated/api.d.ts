/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as crons from "../crons.js";
import type * as firecrawl from "../firecrawl.js";
import type * as firecrawlHelpers from "../firecrawlHelpers.js";
import type * as http from "../http.js";
import type * as incidents from "../incidents.js";

const fullApi: ApiFromModules<{
  crons: typeof crons;
  firecrawl: typeof firecrawl;
  firecrawlHelpers: typeof firecrawlHelpers;
  http: typeof http;
  incidents: typeof incidents;
}> = anyApi as any;

import { anyApi } from "convex/server";

export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "cleanup stale war-room presence",
  { minutes: 5 },
  internal.incidents.cleanupStalePresence
);

export default crons;

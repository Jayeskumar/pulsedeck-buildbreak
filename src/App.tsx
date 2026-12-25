import { ConvexProvider, ConvexReactClient } from "convex/react";
import { LiveConvexWarRoom } from "./components/LiveConvexWarRoom";
import { WarRoomShell } from "./components/WarRoomShell";
import { usePreviewWarRoom } from "./lib/demoFallback";
import { Sentry } from "./lib/sentry";

const convexUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim();
const convexClient = convexUrl ? new ConvexReactClient(convexUrl) : null;

function PreviewWarRoom() {
  const controller = usePreviewWarRoom();
  return <WarRoomShell controller={controller} />;
}

export default function App() {
  return (
    <Sentry.ErrorBoundary
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090d16] p-6 text-center text-slate-200">
          <div className="max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6">
            <h1 className="text-base font-semibold text-white">
              PulseDeck caught an unexpected error
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              The exception was reported via Sentry. Reload to reconnect to the
              Convex war room.
            </p>
          </div>
        </div>
      }
    >
      {convexClient ? (
        <ConvexProvider client={convexClient}>
          <LiveConvexWarRoom />
        </ConvexProvider>
      ) : (
        <PreviewWarRoom />
      )}
    </Sentry.ErrorBoundary>
  );
}

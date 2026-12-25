import * as Sentry from "@sentry/react";

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;

export const isSentryConfigured = Boolean(SENTRY_DSN && SENTRY_DSN.trim().length > 0);

export function initSentry(): void {
  if (!isSentryConfigured) return;

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: import.meta.env.MODE,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 1.0,
    release: "pulsedeck@1.0.0",
  });
}

export function addWarRoomBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, unknown>
): void {
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level: "info",
  });
}

export function captureSimulatedFault(params: {
  incidentCode: string;
  service: string;
  component: string;
  message: string;
}): string {
  const err = new Error(`[${params.incidentCode}] ${params.message}`);
  err.name = "PulseDeckSimulatedFault";

  addWarRoomBreadcrumb("pulsedeck.fault", params.message, {
    incidentCode: params.incidentCode,
    service: params.service,
    component: params.component,
  });

  if (isSentryConfigured) {
    const eventId = Sentry.captureException(err, {
      tags: {
        incidentCode: params.incidentCode,
        service: params.service,
        component: params.component,
        source: "pulsedeck-war-room",
      },
    });
    if (eventId) return eventId;
  }

  return `local_${Math.random().toString(36).slice(2, 10)}`;
}

export { Sentry };

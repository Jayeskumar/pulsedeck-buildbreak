import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { Severity } from "../lib/types";

interface Props {
  defaultCommander: string;
  onClose: () => void;
  onCreate: (input: {
    title: string;
    summary: string;
    service: string;
    severity: Severity;
    commander: string;
    slaMinutes: number;
    sentryIssueUrl?: string;
  }) => Promise<void>;
}

export function NewIncidentModal({
  defaultCommander,
  onClose,
  onCreate,
}: Props) {
  const [title, setTitle] = useState("");
  const [service, setService] = useState("checkout-api");
  const [severity, setSeverity] = useState<Severity>("SEV-1");
  const [commander, setCommander] = useState(defaultCommander);
  const [slaMinutes, setSlaMinutes] = useState(15);
  const [summary, setSummary] = useState("");
  const [sentryIssueUrl, setSentryIssueUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !service.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        title: title.trim(),
        summary:
          summary.trim() ||
          `Active ${severity} incident declared on ${service.trim()}.`,
        service: service.trim(),
        severity,
        commander: commander.trim() || defaultCommander,
        slaMinutes: Number(slaMinutes) || 15,
        sentryIssueUrl: sentryIssueUrl.trim() || undefined,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0f1626] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Declare Incident
              </h2>
              <p className="text-xs text-slate-400">
                Opens a realtime war room & schedules a Convex SLA escalation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Incident Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Payment webhook 502 spike after v2.15 deploy"
              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Affected Service *
              </label>
              <input
                type="text"
                required
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="checkout-api"
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Severity
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["SEV-1", "SEV-2", "SEV-3"] as Severity[]).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => {
                      setSeverity(sev);
                      setSlaMinutes(sev === "SEV-1" ? 15 : sev === "SEV-2" ? 45 : 60);
                    }}
                    className={`rounded-lg border px-2 py-2 font-mono text-xs font-semibold transition ${
                      severity === sev
                        ? sev === "SEV-1"
                          ? "border-rose-500 bg-rose-500/20 text-rose-300"
                          : sev === "SEV-2"
                            ? "border-amber-500 bg-amber-500/20 text-amber-300"
                            : "border-sky-500 bg-sky-500/20 text-sky-300"
                        : "border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Incident Commander
              </label>
              <input
                type="text"
                value={commander}
                onChange={(e) => setCommander(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                SLA Escalation Timer (min)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={slaMinutes}
                onChange={(e) => setSlaMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Impact Summary
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Customer impact, error rates, suspected commit or deploy..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Sentry Issue URL (optional)
            </label>
            <input
              type="url"
              value={sentryIssueUrl}
              onChange={(e) => setSentryIssueUrl(e.target.value)}
              placeholder="https://sentry.io/organizations/.../issues/..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500 disabled:opacity-50"
            >
              {submitting ? "Opening War Room..." : "Declare Incident"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

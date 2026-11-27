'use client';

import { useCallback, useEffect, useState } from 'react';

type Check = { ok: boolean; ms: number; detail: string };
type Health = { ok: boolean; checks: Record<string, Check>; at: string };

const LABEL: Record<string, string> = {
  rpc: 'Fuji RPC',
  relayer: 'Gas sponsor (relayer)',
  auditor: 'Auditor key',
  contract: 'Escrow contract',
  github: 'GitHub API',
  gemini: 'Gemini auditor',
};

/** Pre-warm diagnostics panel shown when visiting /?ops=1 before live stage demos. */
export function OpsPanel() {
  const [show, setShow] = useState(false);
  const [h, setH] = useState<Health | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/health?deep=1', { cache: 'no-store' });
      setH((await res.json()) as Health);
    } catch (e) {
      setH({
        ok: false,
        at: new Date().toISOString(),
        checks: { rpc: { ok: false, ms: 0, detail: (e as Error).message } },
      });
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('ops') !== '1') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
    run();
  }, [run]);

  if (!show) return null;

  return (
    <section aria-label="Pre-warm panel" className="pf-enter mx-auto mt-4 w-full max-w-7xl px-4">
      <div
        className={`rounded-2xl border p-4 shadow-xs backdrop-blur-md ${
          h?.ok
            ? 'border-emerald-500/45 bg-white/95 dark:border-emerald-400/35 dark:bg-[#0d1513]/95'
            : 'border-amber-500/45 bg-white/95 dark:border-amber-400/35 dark:bg-[#0d1513]/95'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Pre-warm panel</h2>
          {h && (
            <span
              role="status"
              aria-live="polite"
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                h.ok ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-zinc-950'
              }`}
            >
              {h.ok ? 'ALL GREEN' : 'CHECK BELOW'}
            </span>
          )}
          <button
            type="button"
            onClick={run}
            disabled={busy}
            className="ml-auto cursor-pointer rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/10"
          >
            {busy ? 'Checking…' : 'Re-check'}
          </button>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {h &&
            Object.entries(h.checks).map(([k, c]) => (
              <li
                key={k}
                className={`rounded-xl border p-3 text-xs ${
                  c.ok
                    ? 'border-emerald-500/20 bg-emerald-50/40 dark:border-emerald-400/15 dark:bg-emerald-950/20'
                    : 'border-red-500/30 bg-red-50/50 dark:border-red-400/25 dark:bg-red-950/25'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${c.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span>{LABEL[k] ?? k}</span>
                  <span className="ml-auto rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-xs text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                    {c.ms} ms
                  </span>
                </div>
                <div className="mt-1.5 break-all font-mono text-xs text-zinc-600 dark:text-zinc-300">{c.detail}</div>
              </li>
            ))}
        </ul>

        {h && (
          <p className="mt-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            Checked {new Date(h.at).toLocaleTimeString()} · JSON endpoint:{' '}
            <a href="/api/health" className="font-mono underline underline-offset-2" target="_blank" rel="noreferrer">
              /api/health
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

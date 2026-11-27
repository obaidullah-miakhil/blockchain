'use client';
// Pre-warm panel (playbook P8): open the app with ?ops=1 ten minutes before the pitch. Everything must be green.
import { useCallback, useEffect, useState } from 'react';

type Check = { ok: boolean; ms: number; detail: string };
type Health = { ok: boolean; checks: Record<string, Check>; at: string };

const LABEL: Record<string, string> = {
  rpc: 'Fuji RPC', relayer: 'Gas sponsor (relayer)', auditor: 'Auditor key', contract: 'Escrow contract', github: 'GitHub API', gemini: 'Gemini auditor',
};

export function OpsPanel() {
  const [show, setShow] = useState(false);
  const [h, setH] = useState<Health | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    try { setH((await (await fetch('/api/health?deep=1', { cache: 'no-store' })).json()) as Health); }
    catch (e) { setH({ ok: false, at: new Date().toISOString(), checks: { rpc: { ok: false, ms: 0, detail: (e as Error).message } } }); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('ops') !== '1') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
    run();
  }, [run]);

  if (!show) return null;
  return (
    <section className="mx-auto mt-4 w-full max-w-7xl px-4">
      <div className={`rounded-2xl border p-4 ${h?.ok ? 'border-emerald-400' : 'border-amber-400'} bg-white dark:bg-zinc-900`}>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Pre-warm panel</h2>
          {h && <span role="status" aria-live="polite" className={`rounded-full px-2 py-0.5 text-xs font-bold ${h.ok ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'}`}>{h.ok ? 'ALL GREEN' : 'CHECK BELOW'}</span>}
          <button type="button" onClick={run} disabled={busy} className="ml-auto cursor-pointer rounded-lg border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700">
            {busy ? 'Checking…' : 'Re-check'}
          </button>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {h && Object.entries(h.checks).map(([k, c]) => (
            <li key={k} className="rounded-lg bg-zinc-50 p-2 text-xs dark:bg-zinc-800">
              <div className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${c.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                {LABEL[k] ?? k}
                <span className="ml-auto font-mono text-zinc-500">{c.ms} ms</span>
              </div>
              <div className="mt-1 break-all text-zinc-600 dark:text-zinc-400">{c.detail}</div>
            </li>
          ))}
        </ul>
        {h && <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">Checked {new Date(h.at).toLocaleTimeString()} · also available as JSON at /api/health</p>}
      </div>
    </section>
  );
}

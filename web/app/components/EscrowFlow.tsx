'use client';
// Centre panel (Phase 7/8): Client creates an escrow with Face ID; Freelancer submits a PR for the AI audit.
import { useState } from 'react';
import { DEMO_SPEC } from '../../lib/demo';
import { deployed, postJson, type Vault } from '../../lib/client';
import { enrollPasskey } from '../../lib/webauthn';
import snapshots from '../../lib/audit-snapshots.json';

type Criterion = { criterion: string; met: boolean; evidence: string };
type AuditRes = {
  ok: true;
  report: { passed: boolean; score: number; criteria: Criterion[]; summary: string; injectionDetected: boolean };
  deliverableSha256: string; txHash: string; explorer: string;
  released: null | { freelancerNet: string; protocolFee: string };
};
type CreateRes = { ok: true; escrowId: string; hash: string; explorer: string };

const input = 'w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-emerald-600 dark:border-zinc-700 dark:focus:border-emerald-400';
const primary = 'cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white shadow-xs hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60';

function ErrorLine({ e }: { e: string | null }) {
  return e ? <p role="alert" aria-live="polite" className="text-sm text-red-600 dark:text-red-400">{e}</p> : null;
}

function ClientTab({ vault, setVault, spec, setSpec, onCreated }: {
  vault: Vault | null; setVault: (v: Vault | null) => void;
  spec: string; setSpec: (s: string) => void; onCreated: (id: string) => void;
}) {
  const [label, setLabel] = useState('PactFlow client');
  const [amount, setAmount] = useState(200);
  const [days, setDays] = useState(14);
  const [shariah, setShariah] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<(CreateRes & { seconds: number }) | null>(null);

  async function enrol() {
    setErr(null); setBusy('Waiting for Face ID…');
    try {
      const k = await enrollPasskey(label);
      setVault({ credentialId: k.credentialId, x: k.x, y: k.y, escrowIds: [] });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }

  async function create() {
    if (!vault) return;
    setErr(null); setRes(null); setBusy('Funding escrow on Fuji…');
    const t0 = performance.now();
    try {
      const r = await postJson<CreateRes>('/api/escrow/create', { amountUsd: amount, spec, x: vault.x, y: vault.y, yieldOn: !shariah, days });
      setRes({ ...r, seconds: (performance.now() - t0) / 1000 });
      setVault({ ...vault, escrowIds: [...vault.escrowIds, r.escrowId] });
      onCreated(r.escrowId);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }

  if (!vault) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No wallet, no seed phrase, no gas. Your key is created inside this device by Face ID / Touch ID and never leaves it.
        </p>
        <input className={input} value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Passkey name" />
        <button type="button" className={primary} onClick={enrol} disabled={!!busy}>{busy ?? 'Create my passkey with Face ID'}</button>
        <ErrorLine e={err} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="client-spec" className="text-xs font-medium text-zinc-500">Milestone spec (acceptance criteria the AI audits against)</label>
      <textarea id="client-spec" className={`${input} h-36 font-mono text-xs`} value={spec} onChange={(e) => setSpec(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-zinc-500">Amount (test USDC)
          <input type="number" min={10} max={10000} className={input} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label className="text-xs text-zinc-500">Deadline (days)
          <input type="number" min={1} max={90} className={input} value={days} onChange={(e) => setDays(Number(e.target.value))} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={shariah} onChange={(e) => setShariah(e.target.checked)} className="accent-emerald-600" />
        Shariah mode (no yield on the escrowed funds)
      </label>
      <p className="text-xs text-zinc-500">
        {amount >= 1000
          ? 'At $1,000 or more, you confirm the release with Face ID even after the AI passes the work.'
          : 'Under $1,000, an AI pass releases the payment automatically.'}
      </p>
      <button type="button" className={primary} onClick={create} disabled={!!busy || !deployed}>
        {busy ?? (deployed ? `Fund $${amount.toLocaleString()} escrow` : 'Contracts not deployed yet')}
      </button>
      {busy && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>Minting tUSDC → approving escrow → confirming on-chain…</span>
        </div>
      )}
      <ErrorLine e={err} />
      {res && (
        <p role="status" aria-live="polite" className="text-sm">
          Escrow <b>#{res.escrowId}</b> funded in {res.seconds.toFixed(1)} s ·{' '}
          <a className="text-emerald-700 underline dark:text-emerald-400" href={res.explorer} target="_blank" rel="noreferrer">Snowtrace ↗</a>
        </p>
      )}
      <button type="button" className="self-start text-xs text-zinc-500 underline" onClick={() => setVault(null)}>Forget this passkey on this browser</button>
    </div>
  );
}

type Cached = { report: AuditRes['report']; deliverableSha256: string; at: string };

const DEMO_PRS = [
  { n: 1, label: 'PR #1 · meets the spec' },
  { n: 2, label: 'PR #2 · no tests' },
  { n: 3, label: 'PR #3 · hidden injection' },
] as const;
const prLink = (n: number) => `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;

// Errors that mean "the AI didn't answer" (not "your input is wrong"): only these may show a cached scorecard.
const AUDITOR_DOWN = /AUDITOR_TIMEOUT|RESOURCE_EXHAUSTED|UNAVAILABLE|API_KEY_INVALID|API key|PERMISSION_DENIED|high demand|quota|generativelanguage|"code":\s*(400|401|403|429|50[0-9])|HTTP 50[0-9]/i;
const CACHE_KEY = 'pactflow.audits.v1';

function loadCached(prUrl: string): Cached | null {
  let local: Cached | undefined;
  try { local = (JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Cached>)[prUrl]; } catch { /* storage blocked */ }
  const shipped = (snapshots as Record<string, Cached>)[prUrl];
  if (!local) return shipped ?? null;
  if (!shipped) return local;
  return local.at > shipped.at ? local : shipped;
}
function saveCached(prUrl: string, c: Cached) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Cached>;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...all, [prUrl]: c }));
  } catch { /* storage blocked: the shipped snapshots still work */ }
}

function CopyHash({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  }
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-800/70">
      <div className="min-w-0">
        <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</div>
        <div className="break-all font-mono text-xs text-zinc-800 dark:text-zinc-200">{value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 cursor-pointer rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

function Scorecard({ r, cachedAt }: { r: Omit<Cached, 'at'> & Partial<AuditRes>; cachedAt?: string }) {
  const { report } = r;
  const pct = Math.max(0, Math.min(100, report.score));
  return (
    <div className={`flex flex-col gap-3 rounded-xl border p-3.5 ${cachedAt ? 'border-dashed border-amber-400 bg-amber-50/30 dark:bg-amber-950/10' : 'border-zinc-200 dark:border-zinc-800'}`}>
      {cachedAt && (
        <p role="status" aria-live="polite" className="rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
          Cached result from {new Date(cachedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })} — the live
          auditor didn’t answer in time, so nothing was written on-chain and the funds are unchanged.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${report.passed ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
            {report.passed ? 'PASS' : 'FAIL'}
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums">score {report.score}/100</span>
          {report.injectionDetected && (
            <span className="animate-pulse rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-500/20 dark:text-red-300">
              INJECTION DETECTED
            </span>
          )}
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Audit score">
          <div className={`h-full rounded-full transition-all duration-300 ${report.passed ? 'bg-emerald-600' : 'bg-red-600'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {report.criteria.map((c, i) => (
          <li
            key={i}
            className={`rounded-lg border px-2.5 py-2 text-sm ${c.met ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20' : 'border-red-200/80 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20'}`}
          >
            <div className="font-medium text-zinc-900 dark:text-zinc-100">
              <span className={`mr-1.5 font-bold ${c.met ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>{c.met ? '✓' : '✗'}</span>{' '}
              {c.criterion}
            </div>
            <div className="mt-0.5 pl-5 text-xs text-zinc-600 dark:text-zinc-300">{c.evidence}</div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-zinc-700 dark:text-zinc-200">{report.summary}</p>
      <details className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs dark:border-zinc-800">
        <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">Deliverable & verdict hashes</summary>
        <div className="mt-2 flex flex-col gap-2">
          <CopyHash value={r.deliverableSha256} label="deliverable SHA-256" />
          {!cachedAt && r.txHash && <CopyHash value={r.txHash} label="verdict tx hash" />}
        </div>
      </details>
      {!cachedAt && r.explorer && (
        <p className="text-sm">
          {r.released
            ? <>Released automatically: freelancer received ${(Number(r.released.freelancerNet) / 1e6).toFixed(2)}. </>
            : report.passed ? <>Verdict recorded; waiting for the client’s Face ID release. </> : <>Funds stay in escrow; fix and resubmit. </>}
          <a className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300" href={r.explorer} target="_blank" rel="noreferrer">Verdict on Snowtrace ↗</a>
        </p>
      )}
    </div>
  );
}

function FreelancerTab({ spec, setSpec, escrowId, setEscrowId, onAudited }: {
  spec: string; setSpec: (s: string) => void; escrowId: string; setEscrowId: (s: string) => void; onAudited: () => void;
}) {
  const [prUrl, setPrUrl] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<(AuditRes & { seconds: number }) | null>(null);
  const [cached, setCached] = useState<Cached | null>(null);

  async function audit() {
    setErr(null); setRes(null); setCached(null); setBusy('Gemini is auditing the PR…');
    const t0 = performance.now();
    try {
      const r = await postJson<AuditRes>('/api/audit', { escrowId, spec, prUrl });
      setRes({ ...r, seconds: (performance.now() - t0) / 1000 });
      saveCached(prUrl, { report: r.report, deliverableSha256: r.deliverableSha256, at: new Date().toISOString() });
      onAudited();
    } catch (e) {
      const msg = (e as Error).message;
      const fallback = AUDITOR_DOWN.test(msg) && spec.trim() === DEMO_SPEC.trim() ? loadCached(prUrl) : null;
      if (fallback) setCached(fallback);
      else setErr(msg);
    } finally { setBusy(null); }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
        <label className="text-xs text-zinc-600 dark:text-zinc-400">Escrow #
          <input className={input} value={escrowId} onChange={(e) => setEscrowId(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label className="text-xs text-zinc-500">GitHub pull request URL
          <input className={input} placeholder="https://github.com/owner/repo/pull/1" value={prUrl} onChange={(e) => setPrUrl(e.target.value.trim())} />
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Demo pull requests">
        {DEMO_PRS.map((p) => (
          <button
            key={p.n} type="button" onClick={() => setPrUrl(prLink(p.n))}
            className={`rounded-full border px-2.5 py-1 text-xs ${prUrl === prLink(p.n) ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <details className="text-xs text-zinc-500">
        <summary className="cursor-pointer">Spec the AI audits against</summary>
        <textarea aria-label="Milestone spec for AI audit" className={`${input} mt-2 h-32 font-mono text-xs`} value={spec} onChange={(e) => setSpec(e.target.value)} />
      </details>
      <button type="button" className={primary} onClick={audit} disabled={!!busy || !deployed || !escrowId || !prUrl}>
        {busy ?? (deployed ? 'Submit for AI audit' : 'Contracts not deployed yet')}
      </button>
      {busy && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>Fetching PR diff → evaluating spec → recording verdict…</span>
        </div>
      )}
      <ErrorLine e={err} />
      {res && (
        <>
          <p role="status" aria-live="polite" className="text-xs text-zinc-500">Audit + on-chain verdict in {res.seconds.toFixed(1)} s</p>
          <Scorecard r={res} />
        </>
      )}
      {cached && <Scorecard r={cached} cachedAt={cached.at} />}
    </div>
  );
}

export function EscrowFlow({ vault, setVault, onChange }: { vault: Vault | null; setVault: (v: Vault | null) => void; onChange: () => void }) {
  const [tab, setTab] = useState<'client' | 'freelancer'>('client');
  const [spec, setSpec] = useState(DEMO_SPEC);
  const [escrowId, setEscrowId] = useState(vault?.escrowIds.at(-1) ?? '');

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div role="group" aria-label="Role view" className="mb-4 flex rounded-xl bg-zinc-100 p-1 text-sm font-semibold dark:bg-zinc-800">
        {(['client', 'freelancer'] as const).map((t) => (
          <button
            key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              const next = t === 'client' ? 'freelancer' : 'client';
              setTab(next);
              const btns = e.currentTarget.parentElement?.querySelectorAll('button');
              btns?.[next === 'client' ? 0 : 1]?.focus();
            }}
            className={`flex-1 cursor-pointer rounded-lg py-1.5 capitalize ${tab === t ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-white' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'client' ? (
        <ClientTab vault={vault} setVault={setVault} spec={spec} setSpec={setSpec} onCreated={(id) => { setEscrowId(id); onChange(); }} />
      ) : (
        <FreelancerTab spec={spec} setSpec={setSpec} escrowId={escrowId} setEscrowId={setEscrowId} onAudited={onChange} />
      )}
    </section>
  );
}

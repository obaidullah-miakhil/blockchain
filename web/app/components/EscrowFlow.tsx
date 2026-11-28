'use client';

import { useState } from 'react';
import snapshots from '../../lib/audit-snapshots.json';
import { deployed, postJson, type Vault } from '../../lib/client';
import { DEMO_SPEC } from '../../lib/demo';
import { enrollPasskey } from '../../lib/webauthn';

type AuditRes = {
  ok: true;
  txHash: string;
  explorer: string;
  deliverableSha256: string;
  report: {
    passed: boolean;
    score: number;
    injectionDetected: boolean;
    criteria: { criterion: string; met: boolean; evidence: string }[];
    summary: string;
  };
  released: { freelancerNet: string; protocolFee: string; yieldCut: string; auditFees: string } | null;
};
type CreateRes = { ok: true; escrowId: string; hash: string; explorer: string };
type Cached = { report: AuditRes['report']; deliverableSha256: string; at: string };

const input =
  'w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400';
const primary =
  'w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-55 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400';

const DEMO_PRS = [
  { n: 1, label: 'PR #1 · meets the spec' },
  { n: 2, label: 'PR #2 · no tests' },
  { n: 3, label: 'PR #3 · hidden injection' },
] as const;

const AMOUNT_PRESETS = [
  { value: 200, hint: 'Auto-pays' },
  { value: 1000, hint: 'Face ID check' },
  { value: 5000, hint: 'Showcase' },
] as const;

const prLink = (n: number) => `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;
const AUDITOR_DOWN = /AUDITOR_TIMEOUT|RESOURCE_EXHAUSTED|UNAVAILABLE|API_KEY_INVALID|API key|PERMISSION_DENIED|high demand|quota|generativelanguage|"code":\s*(400|401|403|429|50[0-9])|HTTP 50[0-9]/i;
const CACHE_KEY = 'pactflow.audits.v1';

function ErrorLine({ e }: { e: string | null }) {
  return e ? (
    <p role="alert" aria-live="polite" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
      {e}
    </p>
  ) : null;
}

function loadCached(prUrl: string): Cached | null {
  let local: Cached | undefined;
  try {
    local = (JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Cached>)[prUrl];
  } catch {
    /* storage blocked */
  }
  const shipped = (snapshots as Record<string, Cached>)[prUrl];
  if (!local) return shipped ?? null;
  if (!shipped) return local;
  return local.at > shipped.at ? local : shipped;
}

function saveCached(prUrl: string, c: Cached) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Cached>;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...all, [prUrl]: c }));
  } catch {
    /* storage blocked */
  }
}

function CopyHash({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.04]">
      <div className="min-w-0">
        <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</div>
        <div className="break-all font-mono text-xs text-zinc-900 dark:text-zinc-100">{value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 cursor-pointer rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:bg-white/[0.08] dark:text-zinc-200 dark:hover:bg-white/15"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

function Scorecard({
  r,
  cachedAt,
  onJumpToLedger,
}: {
  r: Omit<Cached, 'at'> & Partial<AuditRes>;
  cachedAt?: string;
  onJumpToLedger?: () => void;
}) {
  const { report } = r;
  const pct = Math.max(0, Math.min(100, report.score));
  return (
    <div
      className={`pf-enter flex flex-col gap-3 rounded-2xl border p-4 ${
        cachedAt
          ? 'border-dashed border-amber-400 bg-amber-50/40 dark:border-amber-500/50 dark:bg-amber-950/20'
          : 'border-zinc-200 bg-zinc-50/60 dark:border-white/10 dark:bg-white/[0.03]'
      }`}
    >
      {cachedAt && (
        <p role="status" aria-live="polite" className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">
          Cached result from {new Date(cachedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })} — the live
          auditor didn’t answer in time, so nothing was written on-chain and the funds are unchanged.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
              report.passed ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950' : 'bg-red-600 text-white'
            }`}
          >
            {report.passed ? 'PASS' : 'FAIL'}
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">score {report.score}/100</span>
          {report.injectionDetected && (
            <span className="animate-pulse rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-500/25 dark:text-red-300">
              INJECTION DETECTED
            </span>
          )}
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Audit score"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${report.passed ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-red-600'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {report.criteria.map((c, i) => (
          <li
            key={i}
            className={`rounded-xl border px-3 py-2.5 text-sm ${
              c.met
                ? 'border-emerald-200 bg-white dark:border-emerald-500/20 dark:bg-emerald-950/20'
                : 'border-red-200 bg-white dark:border-red-500/25 dark:bg-red-950/20'
            }`}
          >
            <div className="font-medium text-zinc-900 dark:text-zinc-100">
              <span className={`mr-1.5 font-bold ${c.met ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                {c.met ? '✓' : '✗'}
              </span>{' '}
              {c.criterion}
            </div>
            <div className="mt-0.5 pl-5 text-xs text-zinc-600 dark:text-zinc-300">{c.evidence}</div>
          </li>
        ))}
      </ul>

      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">{report.summary}</p>

      <details className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04]">
        <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">Deliverable & verdict hashes</summary>
        <div className="mt-2 flex flex-col gap-2">
          <CopyHash value={r.deliverableSha256} label="deliverable SHA-256" />
          {!cachedAt && r.txHash && <CopyHash value={r.txHash} label="verdict tx hash" />}
        </div>
      </details>

      {!cachedAt && r.explorer && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-50/70 px-3 py-2.5 text-xs dark:border-emerald-400/20 dark:bg-emerald-950/25">
          <p className="text-zinc-800 dark:text-zinc-200">
            {r.released ? (
              <>Released automatically: freelancer received ${(Number(r.released.freelancerNet) / 1e6).toFixed(2)}. </>
            ) : report.passed ? (
              <>Verdict recorded; waiting for the client’s Face ID release. </>
            ) : (
              <>Funds stay in escrow; fix and resubmit. </>
            )}
            <a className="font-semibold text-emerald-700 underline dark:text-emerald-300" href={r.explorer} target="_blank" rel="noreferrer">
              Verdict on Snowtrace ↗
            </a>
          </p>
          {report.passed && !r.released && onJumpToLedger && (
            <button
              type="button"
              onClick={onJumpToLedger}
              className="cursor-pointer rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white md:hidden"
            >
              Open Ledger →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ClientTab({
  vault,
  setVault,
  spec,
  setSpec,
  onCreated,
  onContinueToFreelancer,
}: {
  vault: Vault | null;
  setVault: (v: Vault | null) => void;
  spec: string;
  setSpec: (s: string) => void;
  onCreated: (id: string) => void;
  onContinueToFreelancer: () => void;
}) {
  const [label, setLabel] = useState('PactFlow client');
  const [amount, setAmount] = useState(200);
  const [days, setDays] = useState(14);
  const [shariah, setShariah] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<(CreateRes & { seconds: number }) | null>(null);

  async function enrol() {
    setErr(null);
    setBusy('Waiting for Face ID…');
    try {
      const k = await enrollPasskey(label);
      setVault({ credentialId: k.credentialId, x: k.x, y: k.y, escrowIds: [] });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function create() {
    if (!vault) return;
    setErr(null);
    setRes(null);
    setBusy('Funding escrow on Fuji…');
    const t0 = performance.now();
    try {
      const r = await postJson<CreateRes>('/api/escrow/create', { amountUsd: amount, spec, x: vault.x, y: vault.y, yieldOn: !shariah, days });
      setRes({ ...r, seconds: (performance.now() - t0) / 1000 });
      setVault({ ...vault, escrowIds: [...vault.escrowIds, r.escrowId] });
      onCreated(r.escrowId);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!vault) {
    return (
      <div className="pf-enter flex flex-col gap-3.5">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/70 p-4 dark:border-emerald-400/20 dark:bg-emerald-950/25">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2" />
                <path d="M9 10v1M15 10v1M12 10v3.5l-1 .5M9.5 16c1.5 1.1 3.5 1.1 5 0" />
              </svg>
            </span>
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-white">Step 1: Sign in with your face or fingerprint</div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                No crypto wallet, no password, and no gas fees. Tap below so your phone or laptop creates a secure passkey inside this device.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="passkey-device-label" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Device name (optional)
          </label>
          <input
            id="passkey-device-label"
            className={input}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. My MacBook or iPhone"
            aria-label="Passkey name"
          />
        </div>
        <button type="button" className={primary} onClick={enrol} disabled={!!busy}>
          {busy ?? 'Create my passkey with Face ID'}
        </button>
        <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
          Secured hardware passkey (secp256r1) verified on Avalanche ACP-204.
        </p>
        <ErrorLine e={err} />
      </div>
    );
  }

  return (
    <div className="pf-enter flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-50/50 px-3 py-2 text-xs dark:border-emerald-400/15 dark:bg-emerald-950/20">
        <span className="font-semibold text-emerald-800 dark:text-emerald-300">Step 2: Lock free test money safely</span>
        <button
          type="button"
          className="cursor-pointer text-xs font-medium text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          onClick={() => setVault(null)}
        >
          Forget this passkey on this browser
        </button>
      </div>

      <div>
        <label htmlFor="client-spec" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          Milestone spec (acceptance criteria the AI audits against)
        </label>
        <p className="mb-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          The AI checks the developer’s code strictly against every requirement below.
        </p>
        <textarea id="client-spec" className={`${input} h-32 font-mono text-xs leading-relaxed`} value={spec} onChange={(e) => setSpec(e.target.value)} />
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Amount presets">
        {AMOUNT_PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => setAmount(p.value)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
              amount === p.value
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300'
            }`}
          >
            ${p.value.toLocaleString()} · {p.hint}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Amount (test USDC)
          <input type="number" min={10} max={10000} className={`${input} mt-1 font-mono`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Deadline (days)
          <input type="number" min={1} max={90} className={`${input} mt-1 font-mono`} value={days} onChange={(e) => setDays(Number(e.target.value))} />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2.5 text-sm text-zinc-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200">
        <input type="checkbox" checked={shariah} onChange={(e) => setShariah(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
        <span>
          <span className="block font-medium">Shariah mode (no yield on the escrowed funds)</span>
          <span className="block text-xs text-zinc-500 dark:text-zinc-400">Turns off interest/yield accrual while funds wait in escrow.</span>
        </span>
      </label>

      <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300">
        {amount >= 1000
          ? 'Extra safety check: At $1,000 or more, you confirm the release with Face ID even after the AI passes the work.'
          : 'Fast payout: Under $1,000, an AI pass releases the payment automatically.'}
      </div>

      <button type="button" className={primary} onClick={create} disabled={!!busy || !deployed}>
        {busy ?? (deployed ? `Fund $${amount.toLocaleString()} escrow` : 'Contracts not deployed yet')}
      </button>

      {busy && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>Minting tUSDC → approving escrow → confirming on-chain…</span>
        </div>
      )}

      <ErrorLine e={err} />

      {res && (
        <div className="pf-enter flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-50/80 px-3.5 py-3 dark:border-emerald-400/25 dark:bg-emerald-950/30">
          <p role="status" aria-live="polite" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Escrow <b>#{res.escrowId}</b> funded in {res.seconds.toFixed(1)} s ·{' '}
            <a className="text-emerald-700 underline dark:text-emerald-300" href={res.explorer} target="_blank" rel="noreferrer">
              Snowtrace ↗
            </a>
          </p>
          <button
            type="button"
            onClick={onContinueToFreelancer}
            className="cursor-pointer rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
          >
            Continue to AI Audit →
          </button>
        </div>
      )}
    </div>
  );
}

function FreelancerTab({
  spec,
  setSpec,
  escrowId,
  setEscrowId,
  onAudited,
  onJumpToLedger,
}: {
  spec: string;
  setSpec: (s: string) => void;
  escrowId: string;
  setEscrowId: (s: string) => void;
  onAudited: () => void;
  onJumpToLedger: () => void;
}) {
  const [prUrl, setPrUrl] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<(AuditRes & { seconds: number }) | null>(null);
  const [cached, setCached] = useState<Cached | null>(null);

  async function audit() {
    setErr(null);
    setRes(null);
    setCached(null);
    setBusy('Gemini is auditing the PR…');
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
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="pf-enter flex flex-col gap-3.5">
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-400/15 dark:bg-emerald-950/20 dark:text-emerald-300">
        Step 3: Pick a 1-click sample PR below (or paste any GitHub PR link) to let the AI check the work.
      </div>

      <div className="grid grid-cols-[5.75rem_minmax(0,1fr)] gap-3">
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Escrow #
          <input className={`${input} mt-1 font-mono`} value={escrowId} onChange={(e) => setEscrowId(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          GitHub pull request URL
          <input
            className={`${input} mt-1`}
            placeholder="https://github.com/owner/repo/pull/1"
            value={prUrl}
            onChange={(e) => setPrUrl(e.target.value.trim())}
          />
        </label>
      </div>

      <div>
        <div className="flex flex-wrap gap-1.5" aria-label="Demo pull requests">
          {DEMO_PRS.map((p) => (
            <button
              key={p.n}
              type="button"
              onClick={() => setPrUrl(prLink(p.n))}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                prUrl === prLink(p.n)
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          Tip: Try <b>PR #3</b> to watch the AI catch a sneaky hidden instruction.
        </p>
      </div>

      <details className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400">
        <summary className="cursor-pointer font-medium">Spec the AI audits against</summary>
        <textarea
          aria-label="Milestone spec for AI audit"
          className={`${input} mt-2 h-32 font-mono text-xs`}
          value={spec}
          onChange={(e) => setSpec(e.target.value)}
        />
      </details>

      <button type="button" className={primary} onClick={audit} disabled={!!busy || !deployed || !escrowId || !prUrl}>
        {busy ?? (deployed ? 'Submit for AI audit' : 'Contracts not deployed yet')}
      </button>

      {busy && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>Fetching PR diff → evaluating spec → recording verdict…</span>
        </div>
      )}

      <ErrorLine e={err} />

      {res && (
        <>
          <p role="status" aria-live="polite" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Audit + on-chain verdict in {res.seconds.toFixed(1)} s
          </p>
          <Scorecard r={res} onJumpToLedger={onJumpToLedger} />
        </>
      )}

      {cached && <Scorecard r={cached} cachedAt={cached.at} />}
    </div>
  );
}

/** Center workspace driving Client funding, Freelancer AI audits, and continuous flow progress. */
export function EscrowFlow({
  vault,
  setVault,
  onChange,
  onJumpToLedger,
}: {
  vault: Vault | null;
  setVault: (v: Vault | null) => void;
  onChange: () => void;
  onJumpToLedger?: () => void;
}) {
  const [tab, setTab] = useState<'client' | 'freelancer'>('client');
  const [spec, setSpec] = useState(DEMO_SPEC);
  const [escrowId, setEscrowId] = useState(vault?.escrowIds.at(-1) ?? '');

  const stage = !vault ? 1 : tab === 'client' && !escrowId ? 2 : tab === 'freelancer' ? 3 : 2;
  const pipeline = [
    { n: 1, short: 'Sign in', full: 'Sign in' },
    { n: 2, short: 'Lock', full: 'Lock funds' },
    { n: 3, short: 'Check', full: 'AI check' },
    { n: 4, short: 'Pay', full: 'Get paid' },
  ];

  return (
    <section
      aria-label="Settlement studio"
      className="pf-enter flex flex-col gap-4 rounded-2xl border border-zinc-200/90 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95"
    >
      <div className="flex items-center justify-between gap-1.5 border-b border-zinc-200/70 pb-3 sm:gap-2 dark:border-white/10">
        {pipeline.map((p, idx) => (
          <div key={p.n} className={`flex min-w-0 items-center gap-1.5 ${idx < pipeline.length - 1 ? 'flex-1' : 'shrink-0'}`}>
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                stage >= p.n
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                  : 'bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-400'
              }`}
            >
              {p.n}
            </span>
            <span className={`whitespace-nowrap text-xs font-medium ${stage >= p.n ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>
              <span className="sm:hidden">{p.short}</span>
              <span className="hidden sm:inline">{p.full}</span>
            </span>
            {idx < pipeline.length - 1 && <span className="h-px min-w-2 flex-1 bg-zinc-200 dark:bg-white/10" aria-hidden="true" />}
          </div>
        ))}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Choose your role:</span>
          <span>Hiring = Client · Delivering = Freelancer</span>
        </div>
        <div role="group" aria-label="Role view" className="grid grid-cols-2 rounded-xl border border-zinc-200/80 bg-zinc-100/85 p-1 text-sm font-semibold dark:border-white/10 dark:bg-white/[0.04]">
        {(['client', 'freelancer'] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              const next = t === 'client' ? 'freelancer' : 'client';
              setTab(next);
              const btns = e.currentTarget.parentElement?.querySelectorAll('button');
              btns?.[next === 'client' ? 0 : 1]?.focus();
            }}
            className={`cursor-pointer rounded-lg py-2 capitalize transition-all ${
              tab === t
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-400/35'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
        </div>
      </div>

      {tab === 'client' ? (
        <ClientTab
          vault={vault}
          setVault={setVault}
          spec={spec}
          setSpec={setSpec}
          onCreated={(id) => {
            setEscrowId(id);
            onChange();
          }}
          onContinueToFreelancer={() => setTab('freelancer')}
        />
      ) : (
        <FreelancerTab
          spec={spec}
          setSpec={setSpec}
          escrowId={escrowId}
          setEscrowId={setEscrowId}
          onAudited={onChange}
          onJumpToLedger={onJumpToLedger ?? (() => {})}
        />
      )}
    </section>
  );
}

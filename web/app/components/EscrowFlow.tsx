'use client';
// Centre panel (Phase 7/8): Client creates an escrow with Face ID; Freelancer submits a PR for the AI audit.
import { useState } from 'react';
import { DEMO_SPEC } from '../../lib/demo';
import { deployed, postJson, type Vault } from '../../lib/client';
import { enrollPasskey } from '../../lib/webauthn';

type Criterion = { criterion: string; met: boolean; evidence: string };
type AuditRes = {
  ok: true;
  report: { passed: boolean; score: number; criteria: Criterion[]; summary: string; injectionDetected: boolean };
  deliverableSha256: string; txHash: string; explorer: string;
  released: null | { freelancerNet: string; protocolFee: string };
};
type CreateRes = { ok: true; escrowId: string; hash: string; explorer: string };

const input = 'w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700';
const primary = 'rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60';

function ErrorLine({ e }: { e: string | null }) {
  return e ? <p className="text-sm text-red-600 dark:text-red-400">{e}</p> : null;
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
        <button className={primary} onClick={enrol} disabled={!!busy}>{busy ?? 'Create my passkey with Face ID'}</button>
        <ErrorLine e={err} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="text-xs font-medium text-zinc-500">Milestone spec (acceptance criteria the AI audits against)</label>
      <textarea className={`${input} h-36 font-mono text-xs`} value={spec} onChange={(e) => setSpec(e.target.value)} />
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
      <button className={primary} onClick={create} disabled={!!busy || !deployed}>
        {busy ?? (deployed ? `Fund $${amount.toLocaleString()} escrow` : 'Contracts not deployed yet')}
      </button>
      <ErrorLine e={err} />
      {res && (
        <p className="text-sm">
          Escrow <b>#{res.escrowId}</b> funded in {res.seconds.toFixed(1)} s ·{' '}
          <a className="text-emerald-700 underline dark:text-emerald-400" href={res.explorer} target="_blank" rel="noreferrer">Snowtrace ↗</a>
        </p>
      )}
      <button className="self-start text-xs text-zinc-500 underline" onClick={() => setVault(null)}>Forget this passkey on this browser</button>
    </div>
  );
}

function Scorecard({ r }: { r: AuditRes }) {
  const { report } = r;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${report.passed ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
          {report.passed ? 'PASS' : 'FAIL'}
        </span>
        <span className="font-mono text-sm">score {report.score}/100</span>
        {report.injectionDetected && (
          <span className="animate-pulse rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-500/20 dark:text-red-300">
            INJECTION DETECTED
          </span>
        )}
      </div>
      <ul className="flex flex-col gap-1.5">
        {report.criteria.map((c, i) => (
          <li key={i} className="text-sm">
            <span className={c.met ? 'text-emerald-600' : 'text-red-600'}>{c.met ? '✓' : '✗'}</span> {c.criterion}
            <div className="ml-4 text-xs text-zinc-500">{c.evidence}</div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-zinc-700 dark:text-zinc-300">{report.summary}</p>
      <div className="break-all font-mono text-[11px] text-zinc-500">deliverable SHA-256 {r.deliverableSha256}</div>
      <p className="text-sm">
        {r.released
          ? <>Released automatically: freelancer received ${(Number(r.released.freelancerNet) / 1e6).toFixed(2)}. </>
          : report.passed ? <>Verdict recorded; waiting for the client’s Face ID release. </> : <>Funds stay in escrow; fix and resubmit. </>}
        <a className="text-emerald-700 underline dark:text-emerald-400" href={r.explorer} target="_blank" rel="noreferrer">Verdict on Snowtrace ↗</a>
      </p>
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

  async function audit() {
    setErr(null); setRes(null); setBusy('Gemini is auditing the PR…');
    const t0 = performance.now();
    try {
      const r = await postJson<AuditRes>('/api/audit', { escrowId, spec, prUrl });
      setRes({ ...r, seconds: (performance.now() - t0) / 1000 });
      onAudited();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <label className="text-xs text-zinc-500">Escrow #
          <input className={input} value={escrowId} onChange={(e) => setEscrowId(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label className="text-xs text-zinc-500">GitHub pull request URL
          <input className={input} placeholder="https://github.com/owner/repo/pull/1" value={prUrl} onChange={(e) => setPrUrl(e.target.value.trim())} />
        </label>
      </div>
      <details className="text-xs text-zinc-500">
        <summary className="cursor-pointer">Spec the AI audits against</summary>
        <textarea className={`${input} mt-2 h-32 font-mono text-xs`} value={spec} onChange={(e) => setSpec(e.target.value)} />
      </details>
      <button className={primary} onClick={audit} disabled={!!busy || !deployed || !escrowId || !prUrl}>
        {busy ?? (deployed ? 'Submit for AI audit' : 'Contracts not deployed yet')}
      </button>
      <ErrorLine e={err} />
      {res && (
        <>
          <p className="text-xs text-zinc-500">Audit + on-chain verdict in {res.seconds.toFixed(1)} s</p>
          <Scorecard r={res} />
        </>
      )}
    </div>
  );
}

export function EscrowFlow({ vault, setVault, onChange }: { vault: Vault | null; setVault: (v: Vault | null) => void; onChange: () => void }) {
  const [tab, setTab] = useState<'client' | 'freelancer'>('client');
  const [spec, setSpec] = useState(DEMO_SPEC);
  const [escrowId, setEscrowId] = useState(vault?.escrowIds.at(-1) ?? '');

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex rounded-lg bg-zinc-100 p-1 text-sm font-semibold dark:bg-zinc-800">
        {(['client', 'freelancer'] as const).map((t) => (
          <button
            key={t} onClick={() => setTab(t)}
            className={`flex-1 rounded-md py-1.5 capitalize ${tab === t ? 'bg-white shadow dark:bg-zinc-950' : 'text-zinc-500'}`}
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

'use client';
// Right panel (Phase 8): every escrow via multicall — status, amount, live accruedYield, and client actions.
import { useEffect, useState } from 'react';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, fmtUsd, pc, short, snowtrace, STATUS, type Vault } from '../../lib/client';
import { PasskeyAction } from './PasskeyAction';

const PRESEED = process.env.NEXT_PUBLIC_PRESEED_ESCROW_ID;
const MAX_ROWS = 40;

type Row = {
  id: bigint; status: number; principal: bigint; deadline: bigint; yieldOn: boolean;
  auditCount: number; accrued: bigint; clientKeyX: string; freelancer: string;
};

const CHIP: Record<string, string> = {
  Funded: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  AuditPassed: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300',
  Released: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  Disputed: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  Refunded: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200',
  Resolved: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200',
};

type StepState = 'done' | 'active' | 'pending';
function LifecycleStepper({ status, auditCount }: { status: number; auditCount: number }) {
  const steps: { label: string; state: StepState; tone: string }[] =
    status === 4 || status === 6
      ? [
          { label: 'Funded', state: 'done', tone: 'bg-emerald-500' },
          { label: 'Disputed', state: status === 4 ? 'active' : 'done', tone: 'bg-amber-500' },
          { label: 'Resolved', state: status === 6 ? 'done' : 'pending', tone: 'bg-emerald-500' },
        ]
      : status === 5
        ? [
            { label: 'Funded', state: 'done', tone: 'bg-zinc-500' },
            { label: auditCount > 0 ? `Audited (${auditCount})` : 'Deadline', state: 'done', tone: 'bg-zinc-500' },
            { label: 'Refunded', state: 'done', tone: 'bg-zinc-600' },
          ]
        : [
            { label: 'Funded', state: status === 1 ? 'active' : 'done', tone: status === 1 ? 'bg-sky-500' : 'bg-emerald-500' },
            {
              label: 'Audited',
              state: status === 2 ? 'active' : status === 3 ? 'done' : 'pending',
              tone: status === 2 ? 'bg-violet-500' : 'bg-emerald-500',
            },
            { label: 'Released', state: status === 3 ? 'done' : 'pending', tone: 'bg-emerald-500' },
          ];

  return (
    <div className="mt-2 flex items-center gap-1.5" aria-label={`Lifecycle: ${steps.map((s) => s.label).join(' → ')}`}>
      {steps.map((s, idx) => (
        <div key={s.label} className="flex min-w-0 flex-1 items-center gap-1.5">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className={`h-1.5 w-full rounded-full ${s.state === 'pending' ? 'bg-zinc-200 dark:bg-zinc-800' : s.tone}`} />
            <span className={`truncate text-xs ${s.state === 'pending' ? 'text-zinc-500 dark:text-zinc-400' : 'font-medium text-zinc-800 dark:text-zinc-200'}`}>
              {s.label}
            </span>
          </div>
          {idx < steps.length - 1 && <span className="sr-only">→</span>}
        </div>
      ))}
    </div>
  );
}

async function loadRows(): Promise<Row[]> {
  const base = { address: ESCROW!, abi: escrowAbi } as const;
  const n = await pc.readContract({ ...base, functionName: 'nextEscrowId' });
  const ids: bigint[] = [];
  for (let i = n; i >= 1n && ids.length < MAX_ROWS; i--) ids.push(i);
  if (PRESEED && !ids.includes(BigInt(PRESEED)) && BigInt(PRESEED) <= n) ids.push(BigInt(PRESEED));
  if (!ids.length) return [];
  const contracts = ids.flatMap((id) => [
    { ...base, functionName: 'getEscrow', args: [id] } as const,
    { ...base, functionName: 'accruedYield', args: [id] } as const,
  ]);
  // Multicall3 exists on Fuji; a fresh local anvil has none, so fall back to individual reads.
  const res: unknown[] = await pc.multicall({ allowFailure: false, contracts }).catch(() =>
    Promise.all(ids.flatMap((id) => [
      pc.readContract({ ...base, functionName: 'getEscrow', args: [id] }),
      pc.readContract({ ...base, functionName: 'accruedYield', args: [id] }),
    ])));
  return ids.map((id, i) => {
    const e = res[i * 2] as { status: number; principal: bigint; deadline: bigint; yieldOn: boolean; auditCount: number; clientKeyX: string; freelancer: string };
    return {
      id, status: e.status, principal: e.principal, deadline: e.deadline, yieldOn: e.yieldOn,
      auditCount: e.auditCount, clientKeyX: e.clientKeyX, freelancer: e.freelancer, accrued: res[i * 2 + 1] as bigint,
    };
  });
}

export function Ledger({ vault, refreshKey, onChange }: { vault: Vault | null; refreshKey: number; onChange?: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [bump, setBump] = useState(0);
  const [now, setNow] = useState(0n);
  const [done, setDone] = useState<Record<string, { action: string; explorer: string; seconds: number }>>({});

  useEffect(() => {
    if (!deployed) return;
    let stop = false;
    const tick = () => loadRows().then((r) => { if (!stop) { setRows(r); setNow(BigInt(Math.floor(Date.now() / 1000))); setErr(null); } }).catch((e: Error) => !stop && setErr(e.message.split('\n')[0]));
    tick();
    const t = setInterval(tick, 5000);
    return () => { stop = true; clearInterval(t); };
  }, [refreshKey, bump]);

  const confirmed = (id: bigint, action: string, x: { explorer: string; seconds: number }) => {
    setDone((d) => ({ ...d, [id.toString()]: { action, ...x } }));
    setBump((b) => b + 1);
    onChange?.();
  };
  const sorted = rows ? [...rows].sort((a, b) => (PRESEED && a.id === BigInt(PRESEED) ? -1 : PRESEED && b.id === BigInt(PRESEED) ? 1 : 0)) : [];

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Escrow ledger</h2>
      {!deployed && <p className="text-sm text-zinc-600 dark:text-zinc-400">The ledger appears once the escrow contract is deployed on Fuji.</p>}
      {err && <p role="alert" aria-live="polite" className="text-sm text-red-600 dark:text-red-400">{err}</p>}
      {deployed && rows === null && !err && (
        <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Loading escrows">
          {[0, 1, 2].map((i) => (
            <li key={i} className="animate-pulse rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="h-4 w-8 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                <div className="ml-auto h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <div className="mt-2 h-3 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800/80" />
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {deployed && rows && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 p-4 text-center dark:border-zinc-700 dark:bg-zinc-800/40">
          <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">No escrows on-chain yet</div>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Enroll a Face ID passkey in the Client tab and fund a test USDC milestone to see it appear here.
          </p>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {sorted.map((r) => {
          const st = STATUS[r.status] ?? 'None';
          const mine = !!vault && vault.x.toLowerCase() === r.clientKeyX.toLowerCase();
          const open = st === 'Funded' || st === 'AuditPassed';
          const pinned = PRESEED && r.id === BigInt(PRESEED);
          return (
            <li key={r.id.toString()} className={`rounded-xl border p-3 ${pinned ? 'border-emerald-400' : 'border-zinc-200 dark:border-zinc-800'}`}>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold">#{r.id.toString()}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CHIP[st] ?? ''}`}>{st}</span>
                <span className="ml-auto shrink-0 font-mono text-sm font-semibold tabular-nums">{fmtUsd(r.principal)}</span>
              </div>
              {(pinned || !r.yieldOn || mine) && (
                <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
                  {pinned && <span className="font-semibold text-emerald-700 dark:text-emerald-400">pre-seeded · yield showcase</span>}
                  {!r.yieldOn && <span className="text-zinc-600 dark:text-zinc-400">Shariah mode</span>}
                  {mine && <span className="text-zinc-600 dark:text-zinc-400">your passkey</span>}
                </div>
              )}
              <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-zinc-600 dark:text-zinc-400">
                <span>yield <span className="font-mono tabular-nums">{fmtUsd(r.accrued, 6)}</span></span>
                <span>audits {r.auditCount}</span>
                <span>payee <a className="underline" href={snowtrace('address', r.freelancer)} target="_blank" rel="noreferrer">{short(r.freelancer)}</a></span>
              </div>
              <LifecycleStepper status={r.status} auditCount={r.auditCount} />
              {done[r.id.toString()] && (
                <div role="status" aria-live="polite" className="mt-1">
                  <a href={done[r.id.toString()].explorer} target="_blank" rel="noreferrer" className="block text-xs text-emerald-700 underline dark:text-emerald-400">
                    {done[r.id.toString()].action} confirmed in {done[r.id.toString()].seconds.toFixed(1)} s · Snowtrace ↗
                  </a>
                </div>
              )}
              {mine && open && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <PasskeyAction compact action="release" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'release', x)} />
                  <PasskeyAction compact action="dispute" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'dispute', x)} />
                  {st === 'Funded' && now > 0n && now >= r.deadline && (
                    <PasskeyAction compact action="refund" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'refund', x)} />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

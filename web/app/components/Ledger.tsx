'use client';

import { useEffect, useState } from 'react';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, fmtUsd, pc, short, snowtrace, STATUS, type Vault } from '../../lib/client';
import { downloadPaymentReceiptPdf, type ReceiptRow } from '../../lib/payment-pdf';
import { PasskeyAction } from './PasskeyAction';

const PRESEED = process.env.NEXT_PUBLIC_PRESEED_ESCROW_ID;
const MAX_ROWS = 40;

type Row = ReceiptRow & {
  accrued: bigint;
};

type Filter = 'all' | 'open' | 'settled' | 'mine';

const CHIP: Record<string, string> = {
  Funded: 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300',
  AuditPassed: 'bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-300',
  Released: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300',
  Disputed: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300',
  Refunded: 'bg-zinc-200 text-zinc-800 dark:bg-white/15 dark:text-zinc-200',
  Resolved: 'bg-zinc-200 text-zinc-800 dark:bg-white/15 dark:text-zinc-200',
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
    <div className="mt-2.5 flex items-center gap-1.5" aria-label={`Lifecycle: ${steps.map((s) => s.label).join(' → ')}`}>
      {steps.map((s, idx) => (
        <div key={s.label} className="flex min-w-0 flex-1 items-center gap-1.5">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className={`h-1.5 w-full rounded-full transition-all ${s.state === 'pending' ? 'bg-zinc-200 dark:bg-white/10' : s.tone}`} />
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
  const res: unknown[] = await pc.multicall({ allowFailure: false, contracts }).catch(() =>
    Promise.all(
      ids.flatMap((id) => [
        pc.readContract({ ...base, functionName: 'getEscrow', args: [id] }),
        pc.readContract({ ...base, functionName: 'accruedYield', args: [id] }),
      ]),
    ),
  );
  return ids.map((id, i) => {
    const e = res[i * 2] as {
      status: number;
      principal: bigint;
      createdAt: bigint;
      deadline: bigint;
      yieldOn: boolean;
      auditCount: number;
      clientKeyX: string;
      freelancer: string;
      refundTo: string;
      specSha256: string;
      deliverableSha256: string;
    };
    return {
      id,
      status: e.status,
      principal: e.principal,
      createdAt: e.createdAt,
      deadline: e.deadline,
      yieldOn: e.yieldOn,
      auditCount: e.auditCount,
      clientKeyX: e.clientKeyX,
      freelancer: e.freelancer,
      refundTo: e.refundTo,
      specSha256: e.specSha256,
      deliverableSha256: e.deliverableSha256,
      accrued: res[i * 2 + 1] as bigint,
    };
  });
}

/** Live on-chain escrow ledger with filter controls, lifecycle timelines, and Face ID relay actions. */
export function Ledger({ vault, refreshKey, onChange }: { vault: Vault | null; refreshKey: number; onChange?: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [bump, setBump] = useState(0);
  const [now, setNow] = useState(0n);
  const [filter, setFilter] = useState<Filter>('all');
  const [done, setDone] = useState<Record<string, { action: string; hash?: string; explorer: string; seconds: number }>>({});
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!deployed) return;
    let stop = false;
    const tick = () =>
      loadRows()
        .then((r) => {
          if (!stop) {
            setRows(r);
            setNow(BigInt(Math.floor(Date.now() / 1000)));
            setErr(null);
          }
        })
        .catch((e: Error) => !stop && setErr(e.message.split('\n')[0]));
    tick();
    const t = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [refreshKey, bump]);

  const confirmed = (id: bigint, action: string, x: { hash: string; explorer: string; seconds: number }) => {
    setDone((d) => ({ ...d, [id.toString()]: { action, ...x } }));
    setBump((b) => b + 1);
    onChange?.();
  };

  async function onDownloadPdf(row: Row) {
    const key = row.id.toString();
    setPdfBusyId(key);
    try {
      await downloadPaymentReceiptPdf(row, done[key]?.hash);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPdfBusyId((cur) => (cur === key ? null : cur));
    }
  }

  const sorted = rows
    ? [...rows].sort((a, b) => (PRESEED && a.id === BigInt(PRESEED) ? -1 : PRESEED && b.id === BigInt(PRESEED) ? 1 : 0))
    : [];

  const filtered = sorted.filter((r) => {
    const st = STATUS[r.status] ?? 'None';
    if (filter === 'open') return st === 'Funded' || st === 'AuditPassed' || st === 'Disputed';
    if (filter === 'settled') return st === 'Released' || st === 'Resolved' || st === 'Refunded';
    if (filter === 'mine') return !!vault && vault.x.toLowerCase() === r.clientKeyX.toLowerCase();
    return true;
  });

  return (
    <section
      aria-label="Escrow ledger"
      className="pf-enter rounded-2xl border border-zinc-200/90 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Escrow ledger</h2>
          {rows && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
              {filtered.length}
            </span>
          )}
        </div>

        <div role="group" aria-label="Filter escrows" className="flex items-center gap-1 rounded-xl bg-zinc-100 p-0.5 dark:bg-white/[0.05]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'open', label: 'Open' },
              { id: 'settled', label: 'Done' },
              { id: 'mine', label: 'Mine' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold transition-all ${
                filter === f.id
                  ? 'bg-white text-emerald-700 shadow-2xs dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!deployed && <p className="text-sm text-zinc-600 dark:text-zinc-400">No contract deployed.</p>}
      {err && (
        <p role="alert" aria-live="polite" className="text-sm text-red-600 dark:text-red-400">
          {err}
        </p>
      )}

      {deployed && rows === null && !err && (
        <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Loading escrows">
          {[0, 1, 2].map((i) => (
            <li key={i} className="animate-pulse rounded-xl border border-zinc-200/80 p-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="h-4 w-8 rounded bg-zinc-200 dark:bg-white/10" />
                <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-white/10" />
                <div className="ml-auto h-4 w-20 rounded bg-zinc-200 dark:bg-white/10" />
              </div>
              <div className="mt-2 h-3 w-2/3 rounded bg-zinc-100 dark:bg-white/5" />
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-white/10" />
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-white/10" />
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-white/10" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {deployed && rows && filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 p-4 text-center dark:border-white/15 dark:bg-white/[0.03]">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {rows.length === 0 ? 'No escrows on-chain yet' : 'No matching escrows'}
          </div>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            {rows.length === 0
              ? 'Enroll a Face ID passkey in the Client tab and fund a test USDC milestone to see it appear here.'
              : 'Switch filters above to view all escrows.'}
          </p>
        </div>
      )}

      <ul className="flex flex-col gap-2.5">
        {filtered.map((r) => {
          const st = STATUS[r.status] ?? 'None';
          const mine = !!vault && vault.x.toLowerCase() === r.clientKeyX.toLowerCase();
          const open = st === 'Funded' || st === 'AuditPassed';
          const pinned = PRESEED && r.id === BigInt(PRESEED);
          return (
            <li
              key={r.id.toString()}
              className={`rounded-xl border p-3 transition-colors ${
                pinned
                  ? 'border-emerald-500/45 bg-emerald-50/35 dark:border-emerald-400/35 dark:bg-emerald-950/20'
                  : mine && open
                    ? 'border-emerald-500/25 bg-white dark:border-emerald-400/20 dark:bg-white/[0.03]'
                    : 'border-zinc-200/85 bg-zinc-50/40 dark:border-white/10 dark:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-zinc-900 dark:text-white">#{r.id.toString()}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP[st] ?? ''}`}>{st}</span>
                <span className="ml-auto shrink-0 font-mono text-sm font-bold tabular-nums text-zinc-900 dark:text-white">{fmtUsd(r.principal)}</span>
              </div>

              {(pinned || !r.yieldOn || mine) && (
                <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
                  {pinned && <span className="font-semibold text-emerald-700 dark:text-emerald-300">pre-seeded</span>}
                  {!r.yieldOn && <span className="text-zinc-600 dark:text-zinc-400">shariah</span>}
                  {mine && <span className="font-medium text-emerald-700 dark:text-emerald-400">your passkey</span>}
                </div>
              )}

              <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  yield <span className="font-mono tabular-nums">{fmtUsd(r.accrued, 6)}</span>
                </span>
                <span>audits {r.auditCount}</span>
                <span>
                  payee{' '}
                  <a className="underline underline-offset-2" href={snowtrace('address', r.freelancer)} target="_blank" rel="noreferrer">
                    {short(r.freelancer)}
                  </a>
                </span>
              </div>

              <LifecycleStepper status={r.status} auditCount={r.auditCount} />

              {done[r.id.toString()] && (
                <div role="status" aria-live="polite" className="mt-2">
                  <a
                    href={done[r.id.toString()].explorer}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-xs font-medium text-emerald-700 underline dark:text-emerald-300"
                  >
                    {done[r.id.toString()].action} confirmed in {done[r.id.toString()].seconds.toFixed(1)} s · Snowtrace ↗
                  </a>
                </div>
              )}

              {mine && open && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <PasskeyAction compact action="release" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'release', x)} />
                  <PasskeyAction compact action="dispute" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'dispute', x)} />
                  {st === 'Funded' && now > 0n && now >= r.deadline && (
                    <PasskeyAction compact action="refund" id={r.id} credentialId={vault!.credentialId} onDone={(x) => confirmed(r.id, 'refund', x)} />
                  )}
                </div>
              )}

              {(st === 'Released' || st === 'Resolved' || st === 'Refunded') && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onDownloadPdf(r)}
                    disabled={pdfBusyId === r.id.toString()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/20"
                  >
                    {pdfBusyId === r.id.toString() ? 'Generating Payment PDF…' : 'Download Payment PDF'}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

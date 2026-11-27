'use client';
// Left panel (Phase 6/8): savings calculator. Every assumption is visible and editable (web/lib/fees.ts).
import { useMemo, useState } from 'react';
import { compareRails, DEFAULTS, unitEconomics, type Assumptions } from '../../lib/fees';

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function Pct({ label, value, onChange, max }: { label: string; value: number; onChange: (v: number) => void; max: number }) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs">
      <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number" min={0} max={max} step={0.1} value={value}
          onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
          className="w-16 rounded border border-zinc-300 bg-transparent px-1.5 py-0.5 text-right font-mono dark:border-zinc-700"
        />%
      </span>
    </label>
  );
}

export function Savings() {
  const [amount, setAmount] = useState(5000);
  const [a, setA] = useState<Assumptions>(DEFAULTS);
  const rails = useMemo(() => compareRails(amount, a), [amount, a]);
  const ue = useMemo(() => unitEconomics(amount), [amount]);
  const honest = rails[rails.length - 1];

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Savings on one invoice</h2>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-mono text-3xl font-bold tabular-nums">{money(amount)}</span>
          <span className="text-xs text-zinc-600 dark:text-zinc-400">milestone</span>
        </div>
        <input
          type="range" min={500} max={50000} step={500} value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="mt-2 w-full accent-emerald-600" aria-label="Invoice amount"
        />

        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-600 dark:text-zinc-400">
              <th className="py-1 font-medium">Rail</th>
              <th className="py-1 text-right font-medium">Fee drag</th>
              <th className="py-1 text-right font-medium">You save</th>
            </tr>
          </thead>
          <tbody>
            {rails.map((r, i) => {
              const isPf = i >= 4;
              const fair = r.name === 'Payoneer ACH + FX';
              const save = r.cost - honest.cost;
              return (
                <tr
                  key={r.name}
                  title={r.notes}
                  className={`border-t border-zinc-100 dark:border-zinc-800 ${fair ? 'bg-amber-50 dark:bg-amber-500/10' : ''} ${isPf ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}`}
                >
                  <td className="py-1.5 pr-2">
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>{r.name}</span>
                      {fair && <span className="inline-block whitespace-nowrap rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-900">fair comparison</span>}
                    </span>
                    <div className="text-xs font-normal text-zinc-600 dark:text-zinc-400">{r.notes}</div>
                  </td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right font-mono tabular-nums">{money(r.cost)}</td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right font-mono tabular-nums">
                    {isPf ? '—' : (
                      <>
                        {money(save)}
                        {fair && <span className="block text-xs font-semibold">{`(−${Math.round((save / r.cost) * 100)}%)`}</span>}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
          “You save” compares against PactFlow PK including the PKR off-ramp. Upwork and Fiverr also bring client discovery;
          PactFlow is for clients you already have.
        </p>

        <div className="mt-3 flex flex-col gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <Pct label="USDC → PKR off-ramp" value={a.offRampPct} max={10} onChange={(v) => setA({ ...a, offRampPct: v })} />
          <Pct label="Payoneer FX markup" value={a.payoneerFxPct} max={10} onChange={(v) => setA({ ...a, payoneerFxPct: v })} />
          <Pct label="Upwork freelancer fee" value={a.upworkFreelancerPct} max={15} onChange={(v) => setA({ ...a, upworkFreelancerPct: v })} />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Unit economics · this escrow</h2>
        <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{money(ue.revenue)}</div>
        <div className="text-xs text-zinc-600 dark:text-zinc-400">protocol revenue at {ue.grossMarginPct}% gross margin (14-day hold, 1 audit)</div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-zinc-600 dark:text-zinc-400">0.75% release fee</dt><dd className="text-right font-mono tabular-nums">{money(ue.fee)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">AI audit fee</dt><dd className="text-right font-mono tabular-nums">{money(ue.auditFees)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">20% of float yield</dt><dd className="text-right font-mono tabular-nums">{money(ue.yieldCut)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">Client rebate (80%)</dt><dd className="text-right font-mono tabular-nums">{money(ue.clientRebate)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">Direct cost</dt><dd className="text-right font-mono tabular-nums">{money(ue.directCost)}</dd>
        </dl>
      </div>
    </section>
  );
}

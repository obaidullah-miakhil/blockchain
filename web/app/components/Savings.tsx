'use client';

import { useMemo, useState } from 'react';
import { compareRails, DEFAULTS, unitEconomics, type Assumptions } from '../../lib/fees';

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const PRESETS = [1000, 5000, 10000, 25000] as const;

function PctField({ label, value, onChange, max }: { label: string; value: number; onChange: (v: number) => void; max: number }) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs">
      <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          min={0}
          max={max}
          step={0.1}
          value={value}
          onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
          className="w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-right font-mono text-zinc-900 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-100"
        />
        <span className="text-zinc-500 dark:text-zinc-400">%</span>
      </span>
    </label>
  );
}

/** Interactive invoice fee comparison and unit-economics breakdown studio. */
export function Savings() {
  const [amount, setAmount] = useState(5000);
  const [a, setA] = useState<Assumptions>(DEFAULTS);
  const rails = useMemo(() => compareRails(amount, a), [amount, a]);
  const ue = useMemo(() => unitEconomics(amount), [amount]);
  const honest = rails[rails.length - 1];
  const payoneer = rails[3];
  const saveVsPayoneer = Math.max(0, payoneer.cost - honest.cost);
  const savePct = payoneer.cost > 0 ? Math.round((saveVsPayoneer / payoneer.cost) * 100) : 0;

  const feeShare = ue.revenue > 0 ? Math.round((ue.fee / ue.revenue) * 100) : 0;
  const auditShare = ue.revenue > 0 ? Math.round((ue.auditFees / ue.revenue) * 100) : 0;
  const yieldShare = Math.max(0, 100 - feeShare - auditShare);

  return (
    <section aria-label="Savings and unit economics" className="pf-enter flex flex-col gap-4">
      <div className="rounded-2xl border border-zinc-200/90 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Savings on one invoice</h2>
          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            Save {money(saveVsPayoneer)} (−{savePct}%)
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          Slide to your project size to see how much extra money stays with the freelancer vs traditional platforms.
        </p>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-white">{money(amount)}</span>
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">milestone</span>
        </div>

        <input
          type="range"
          min={500}
          max={50000}
          step={500}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="mt-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-400"
          aria-label="Invoice amount"
        />

        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setAmount(p)}
              className={`cursor-pointer rounded-lg border py-1 font-mono text-xs font-semibold transition-all ${
                amount === p
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              ${(p / 1000).toFixed(0)}k
            </button>
          ))}
        </div>

        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200/80 text-left text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-400">
              <th className="py-1.5 font-medium">Rail</th>
              <th className="py-1.5 text-right font-medium">Fee drag</th>
              <th className="py-1.5 text-right font-medium">You save</th>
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
                  className={`border-b border-zinc-100 last:border-b-0 dark:border-white/[0.06] ${
                    fair ? 'bg-amber-50/90 dark:bg-amber-500/10' : ''
                  } ${isPf ? 'font-semibold text-emerald-700 dark:text-emerald-300' : ''}`}
                >
                  <td className="py-2 pr-2">
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>{r.name}</span>
                      {fair && (
                        <span className="inline-block whitespace-nowrap rounded-md bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-400/25 dark:text-amber-200">
                          fair comparison
                        </span>
                      )}
                    </span>
                    <div className="mt-0.5 text-xs font-normal text-zinc-600 dark:text-zinc-400">{r.notes}</div>
                  </td>
                  <td className="whitespace-nowrap py-2 pl-2 text-right font-mono tabular-nums">{money(r.cost)}</td>
                  <td className="whitespace-nowrap py-2 pl-2 text-right font-mono tabular-nums">
                    {isPf ? (
                      '—'
                    ) : (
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

        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          “You save” compares against PactFlow PK including the PKR off-ramp. Upwork and Fiverr also bring client discovery; PactFlow is for
          clients you already have.
        </p>

        <div className="mt-3 flex flex-col gap-2 border-t border-zinc-200/70 pt-3 dark:border-white/10">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            <span>Assumptions</span>
            <button
              type="button"
              onClick={() => setA(DEFAULTS)}
              className="cursor-pointer text-xs font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-400"
            >
              Reset
            </button>
          </div>
          <PctField label="USDC → PKR off-ramp" value={a.offRampPct} max={10} onChange={(v) => setA({ ...a, offRampPct: v })} />
          <PctField label="Payoneer FX markup" value={a.payoneerFxPct} max={10} onChange={(v) => setA({ ...a, payoneerFxPct: v })} />
          <PctField label="Upwork freelancer fee" value={a.upworkFreelancerPct} max={15} onChange={(v) => setA({ ...a, upworkFreelancerPct: v })} />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/90 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Unit economics · this escrow</h2>
          <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            {ue.grossMarginPct}% margin
          </span>
        </div>

        <div className="mt-1.5 font-mono text-3xl font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300">
          {money(ue.revenue)}
        </div>
        <div className="text-xs text-zinc-600 dark:text-zinc-400">
          protocol revenue at {ue.grossMarginPct}% gross margin (14-day hold, 1 audit) — how fees stay at 0.75% instead of 10–25%.
        </div>

        <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10" aria-hidden="true">
          <div className="bg-emerald-600 transition-all duration-300" style={{ width: `${feeShare}%` }} />
          <div className="bg-teal-400 transition-all duration-300" style={{ width: `${auditShare}%` }} />
          <div className="bg-sky-400 transition-all duration-300" style={{ width: `${yieldShare}%` }} />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-zinc-600 dark:text-zinc-400">0.75% release fee</dt>
          <dd className="text-right font-mono tabular-nums">{money(ue.fee)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">AI audit fee</dt>
          <dd className="text-right font-mono tabular-nums">{money(ue.auditFees)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">20% of float yield</dt>
          <dd className="text-right font-mono tabular-nums">{money(ue.yieldCut)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">Client rebate (80%)</dt>
          <dd className="text-right font-mono tabular-nums">{money(ue.clientRebate)}</dd>
          <dt className="text-zinc-600 dark:text-zinc-400">Direct cost</dt>
          <dd className="text-right font-mono tabular-nums">{money(ue.directCost)}</dd>
        </dl>
      </div>
    </section>
  );
}

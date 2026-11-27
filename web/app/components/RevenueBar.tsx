'use client';
// Top bar (Phase 8): live revenue counters read from the contract, polled every 3 s.
import { useEffect, useRef, useState } from 'react';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, fmtUsd, pc, snowtrace } from '../../lib/client';

type Counters = { gmv: bigint; revenue: bigint; audits: bigint; block: bigint };

function Counter({ label, value, flash }: { label: string; value: string; flash: boolean }) {
  return (
    <div className={`flex-1 rounded-lg px-2.5 py-1.5 transition-colors duration-700 sm:flex-none sm:px-3 ${flash ? 'bg-emerald-400/30' : 'bg-white/5'}`}>
      <div className="whitespace-nowrap text-xs uppercase tracking-wide text-zinc-300">{label}</div>
      <div className="whitespace-nowrap font-mono text-base font-semibold tabular-nums text-white sm:text-lg">{value}</div>
    </div>
  );
}

export function RevenueBar() {
  const [c, setC] = useState<Counters | null>(null);
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState(false);
  const prev = useRef<Counters | null>(null);

  useEffect(() => {
    let stop = false;
    async function tick() {
      try {
        const block = await pc.getBlockNumber();
        let next: Counters = { gmv: 0n, revenue: 0n, audits: 0n, block };
        if (deployed) {
          const base = { address: ESCROW!, abi: escrowAbi } as const;
          const [gmv, revenue, audits] = await Promise.all([
            pc.readContract({ ...base, functionName: 'totalGmvSettled' }),
            pc.readContract({ ...base, functionName: 'totalProtocolRevenue' }),
            pc.readContract({ ...base, functionName: 'totalAuditFees' }),
          ]);
          next = { gmv, revenue, audits, block };
        }
        if (stop) return;
        const p = prev.current;
        if (p) {
          const diff = { gmv: p.gmv !== next.gmv, revenue: p.revenue !== next.revenue, audits: p.audits !== next.audits };
          if (diff.gmv || diff.revenue || diff.audits) {
            setChanged(diff);
            setTimeout(() => !stop && setChanged({}), 1500);
          }
        }
        prev.current = next;
        setC(next);
        setErr(false);
      } catch {
        if (!stop) setErr(true);
      }
    }
    tick();
    const t = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  return (
    <header className="bg-zinc-950 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <div className="mr-auto">
          <div className="text-lg font-bold tracking-tight">PactFlow PK</div>
          <div className="text-xs text-zinc-300">AI-verified milestone escrow</div>
        </div>
        <a
          href={deployed ? snowtrace('address', ESCROW!) : 'https://testnet.snowtrace.io'}
          target="_blank" rel="noreferrer"
          className="order-2 flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/10 sm:order-3"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${err ? 'bg-red-500' : c ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
          {err ? 'RPC unreachable' : <>Live on Avalanche Fuji{c && <> · block <span className="font-mono">{c.block.toString()}</span></>}</>}
        </a>
        {deployed ? (
          <div className="order-3 flex w-full flex-wrap gap-2 sm:order-2 sm:w-auto sm:flex-nowrap sm:items-center sm:gap-3">
            <Counter label="GMV settled" value={c ? fmtUsd(c.gmv) : '…'} flash={!!changed.gmv} />
            <Counter label="Protocol revenue" value={c ? fmtUsd(c.revenue, 6) : '…'} flash={!!changed.revenue} />
            <Counter label="AI audit fees" value={c ? fmtUsd(c.audits) : '…'} flash={!!changed.audits} />
          </div>
        ) : (
          <span className="order-3 rounded-lg bg-amber-500/20 px-3 py-1.5 text-sm text-amber-200 sm:order-2">Contracts not deployed yet</span>
        )}
      </div>
    </header>
  );
}

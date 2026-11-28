'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, fmtUsd, pc, snowtrace } from '../../lib/client';
import { ThemeToggle } from './ThemeProvider';
import { useViewport } from './ViewportProvider';

type Counters = { gmv: bigint; revenue: bigint; audits: bigint; block: bigint };

const NAV_LINKS = [
  { href: '/', label: 'App Home' },
  { href: '/compliance', label: 'Compliance' },
  { href: '/lab', label: 'Passkey Lab' },
] as const;

function useCountUp(target: bigint | null, durationMs = 350): bigint | null {
  const [val, setVal] = useState<bigint | null>(target);
  const curRef = useRef<bigint | null>(target);

  useEffect(() => {
    if (target === null) return;
    const from = curRef.current;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    if (from === null || from === target || reduced) {
      raf = requestAnimationFrame(() => {
        curRef.current = target;
        setVal(target);
      });
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = p >= 1 ? target : from + BigInt(Math.round(Number(target - from) * eased));
      curRef.current = next;
      setVal(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return val;
}

function TelemetryTile({ label, hint, value, flash, accent = false }: { label: string; hint?: string; value: string; flash: boolean; accent?: boolean }) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border px-3.5 py-2 transition-all duration-500 ${
        flash
          ? 'border-emerald-500/60 bg-emerald-500/12 shadow-sm shadow-emerald-500/10 dark:border-emerald-400/60 dark:bg-emerald-400/15'
          : accent
            ? 'border-emerald-500/25 bg-emerald-50/70 dark:border-emerald-400/20 dark:bg-emerald-950/30'
            : 'border-zinc-200/80 bg-white/80 dark:border-white/10 dark:bg-white/[0.04]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-400">{label}</span>
        {flash && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />}
      </div>
      <div className="mt-0.5 whitespace-nowrap font-mono text-base font-bold tabular-nums text-zinc-900 sm:text-xl dark:text-white">
        {value}
      </div>
      {hint && <div className="mt-0.5 hidden text-xs text-zinc-500 sm:block dark:text-zinc-400">{hint}</div>}
    </div>
  );
}

/** Global frosted navigation bar and live Avalanche Fuji contract telemetry strip. */
export function RevenueBar({ refreshKey = 0, showMetrics = true }: { refreshKey?: number; showMetrics?: boolean }) {
  const pathname = usePathname();
  const { isMobile } = useViewport();
  const [c, setC] = useState<Counters | null>(null);
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState(false);
  const prev = useRef<Counters | null>(null);

  const gmvShown = useCountUp(c ? c.gmv : null);
  const revShown = useCountUp(c ? c.revenue : null);
  const auditShown = useCountUp(c ? c.audits : null);

  useEffect(() => {
    if (!showMetrics) return;
    let stop = false;
    let flashTimer: ReturnType<typeof setTimeout> | undefined;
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
            clearTimeout(flashTimer);
            flashTimer = setTimeout(() => !stop && setChanged({}), 1500);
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
    return () => {
      stop = true;
      clearInterval(t);
      clearTimeout(flashTimer);
    };
  }, [refreshKey, showMetrics]);

  return (
    <header className="relative z-30 border-b border-zinc-200/80 bg-white/88 text-zinc-900 backdrop-blur-xl md:sticky md:top-0 dark:border-white/10 dark:bg-[#090f0d]/88 dark:text-zinc-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:gap-3 sm:py-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          <Link href="/" className="mr-auto flex items-center gap-2.5 rounded-xl focus-visible:outline-emerald-500">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm shadow-emerald-600/20 ring-1 ring-emerald-400/30"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l7 3v5c0 4.97-3.05 9.18-7 10.5C8.05 20.18 5 15.97 5 11V6l7-3z" />
                <path d="M9.5 12l1.75 1.75L15 10" />
              </svg>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold leading-none tracking-tight sm:text-xl">PactFlow PK</span>
                <span className="hidden rounded-full bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-emerald-700 sm:inline-block dark:bg-emerald-400/15 dark:text-emerald-300">
                  Fuji
                </span>
              </div>
              <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">AI-verified milestone escrow</div>
            </div>
          </Link>

          <nav aria-label="Primary pages" className="hidden items-center gap-1 rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-1 md:flex dark:border-white/10 dark:bg-white/[0.04]">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {showMetrics && (
              <a
                href={deployed ? snowtrace('address', ESCROW!) : 'https://testnet.snowtrace.io'}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/10"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    err ? 'bg-red-500' : c ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]' : 'bg-zinc-400'
                  }`}
                />
                {err ? (
                  <span>RPC unreachable</span>
                ) : (
                  <span className="whitespace-nowrap">
                    <span className="hidden sm:inline">Live on Avalanche Fuji</span>
                    <span className="sm:hidden">Fuji</span>
                    {c && (
                      <>
                        {' · '}
                        <span className="font-mono tabular-nums">#{c.block.toString()}</span>
                      </>
                    )}
                  </span>
                )}
              </a>
            )}
            <ThemeToggle compact={isMobile} />
          </div>
        </div>

        {/* Mobile page links strip so navigation stays 1-tap reachable on narrow screens */}
        <nav aria-label="Mobile page navigation" className="grid grid-cols-3 gap-1.5 md:hidden">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap rounded-xl py-1.5 text-center text-xs font-semibold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                    : 'border border-zinc-200/90 bg-zinc-100/70 text-zinc-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {showMetrics && (
          deployed ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              <div className="col-span-2 sm:col-span-1">
                <TelemetryTile label="Total settled (GMV)" hint="Paid out across all milestones" value={gmvShown !== null ? fmtUsd(gmvShown) : '…'} flash={!!changed.gmv} accent />
              </div>
              <TelemetryTile label="Protocol revenue" hint="0.75% fee + audits + float yield" value={revShown !== null ? fmtUsd(revShown, 6) : '…'} flash={!!changed.revenue} />
              <TelemetryTile label="AI audit fees" hint="$0.50 per PR check" value={auditShown !== null ? fmtUsd(auditShown) : '…'} flash={!!changed.audits} />
            </div>
          ) : (
            <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
              Contracts not deployed yet — run <code className="font-mono">bash scripts/local-chain.sh</code> for local testing.
            </div>
          )
        )}

        {err && (
          <span className="sr-only" role="alert" aria-live="polite">
            Avalanche Fuji RPC unreachable
          </span>
        )}
      </div>
    </header>
  );
}

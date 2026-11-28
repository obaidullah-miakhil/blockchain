'use client';

import Link from 'next/link';
import { AppShell } from './AppShell';
import { OpsPanel } from './OpsPanel';

const PILLARS = [
  { n: '01', title: 'Zero-Ghost Payouts', desc: 'Locked up front — paid fast once AI checks your work.' },
  { n: '02', title: 'Scam-Proof AI Check', desc: 'Hiring? AI inspects pull requests & blocks fake code.' },
  { n: '03', title: 'Unbreakable Vault', desc: 'Face ID + on-chain lock. Optional 0% Shariah mode.' },
  { n: '04', title: 'Keep 98.2% Net', desc: 'Pay 0.75% instead of 3.5–25% cuts — zero wallets.' },
] as const;

const METRICS = [
  { label: 'All-in cost on $5,000', val: '$87.62', note: 'Half of Payoneer ACH ($173.75)' },
  { label: 'AI proof check', val: '~2 sec', note: 'Catches bad code & prompt hacks' },
  { label: 'Auto or Face ID payout', val: '$1,000', note: 'Instant below · Biometric above' },
] as const;

/** Crisp executive landing page explaining PactFlow PK cleanly before launching the app. */
export function Landing() {
  return (
    <AppShell showMetrics={false}>
      <OpsPanel />

      <main className="pf-enter mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-10 sm:py-16">
        {/* Hero */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/15 dark:text-emerald-300">
              Built for Freelancers &amp; Clients
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-white">
              Stop losing cuts. Stop fearing scams.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              Hiring or freelancing? Lock milestone cash in an unbreakable vault — AI verifies the code, Face ID hits pay, and you slash fees in half with zero crypto wallets.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                Go to App →
              </Link>
              <a
                href="/PactFlowPK_Project_Manual.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/12"
              >
                Project Manual (PDF)
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            {METRICS.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div>
                  <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{m.label}</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">{m.note}</div>
                </div>
                <div className="font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{m.val}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Concise Explainers (< 2 lines each) */}
        <section aria-label="How PactFlow PK works" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div
              key={p.n}
              className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {p.n}
              </span>
              <h2 className="mt-3 text-base font-bold text-zinc-900 dark:text-white">{p.title}</h2>
              <p className="mt-1.5 text-sm leading-snug text-zinc-600 dark:text-zinc-300">{p.desc}</p>
            </div>
          ))}
        </section>

        {/* Compact Comparison Strip */}
        <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Fair for clients. Safe for freelancers.</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                Keep 98.2% of a $5,000 milestone even after PKR cash-out — backed by tamper-proof smart contracts.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/compliance"
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200"
              >
                Compliance
              </Link>
              <Link
                href="/app"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
              >
                Go to App →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

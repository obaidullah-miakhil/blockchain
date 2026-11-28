import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: 'Compliance · PactFlow PK',
  description: 'Testnet status and mainnet compliance path for PactFlow PK.',
};

const ESCROW = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;

/** Regulatory transparency briefing wrapped in the unified light/dark AppShell. */
export default function Compliance() {
  return (
    <AppShell showMetrics={false}>
      <main className="pf-enter mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
        <div className="rounded-2xl border border-zinc-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-emerald-300 dark:hover:bg-white/10"
            >
              ← Back to PactFlow PK
            </Link>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200">
              Avalanche Fuji Testnet Only
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">Compliance one-pager</h1>
          <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">Last updated November 27, 2026</p>
          <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-zinc-800 dark:border-emerald-400/20 dark:bg-emerald-950/25 dark:text-zinc-200">
            <b className="text-emerald-800 dark:text-emerald-300">In plain English:</b> Only practice play-money (<code className="font-mono">tUSDC</code>) runs today on testnet. Neither PactFlow nor the AI can redirect funds, large payouts require your Face ID tap, and live rupee payouts launch only through PVARA-licensed partners.
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            <div className="mb-2 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                01
              </span>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">Today: testnet only</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
              <li>
                PactFlow PK runs on the Avalanche Fuji <b>testnet</b>. No real money is involved.
              </li>
              <li>
                Escrows hold <b>tUSDC</b>, a test token with no value that anyone can mint from a capped faucet.
              </li>
              <li>Gas is paid with free test AVAX by our sponsor wallet; users never buy or hold crypto.</li>
              {ESCROW && (
                <li>
                  The escrow contract is public and verified:{' '}
                  <a
                    className="break-all font-mono text-xs font-medium text-emerald-700 underline dark:text-emerald-300"
                    href={`https://testnet.snowtrace.io/address/${ESCROW}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ESCROW}
                  </a>
                  .
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            <div className="mb-2 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                02
              </span>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">Mainnet path: only through licensed partners</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
              <li>
                Pakistan’s Virtual Assets Act 2026 gives the Pakistan Virtual Assets Regulatory Authority (PVARA) statutory status to license and
                supervise virtual-asset service providers.
              </li>
              <li>
                PVARA has said that any pilot or partnership involving virtual assets needs <b>prior regulatory authorisation</b>. We will not launch on
                mainnet without it: either through PVARA’s regulatory process or sandbox, or with a PVARA-licensed partner.
              </li>
              <li>
                <b>PKR conversion</b> (USDC → rupees) will happen only through PVARA-licensed providers. PactFlow does not convert currency itself.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            <div className="mb-2 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                03
              </span>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">Audit trail for every milestone</h2>
            </div>
            <p className="text-sm text-zinc-700 dark:text-zinc-300">
              Each escrow keeps an on-chain record that helps with export-income documentation:
            </p>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
              <li>the hash of the agreed spec (when the client funds),</li>
              <li>the SHA-256 of the exact pull request the AI audited, and the hash of its scorecard,</li>
              <li>the transaction hashes of funding, the verdict, and the release, dispute or refund.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            <div className="mb-2 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                04
              </span>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">Who controls the money</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
              <li>The smart contract holds funds. The AI auditor key can only record a verdict; it cannot move money anywhere.</li>
              <li>From $1,000 up, the client must confirm a release with Face ID even after the AI passes the work.</li>
              <li>The arbiter can only split a disputed escrow between its two parties. After the deadline, an escrow that never passed can be refunded to the client.</li>
              <li>Optional Shariah mode turns off yield on escrowed funds.</li>
            </ul>
          </section>
        </div>
      </main>
    </AppShell>
  );
}

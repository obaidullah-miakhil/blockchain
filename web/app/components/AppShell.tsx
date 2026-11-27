'use client';

import Link from 'next/link';
import { deployed, ESCROW, snowtrace } from '../../lib/client';
import { QR } from './QR';
import { RevenueBar } from './RevenueBar';

/** Consistent header + canvas + QR footer wrapper across all PactFlow PK routes. */
export function AppShell({
  children,
  refreshKey = 0,
  showMetrics = false,
  hasMobileDock = false,
}: {
  children: React.ReactNode;
  refreshKey?: number;
  showMetrics?: boolean;
  hasMobileDock?: boolean;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col text-zinc-900 dark:text-zinc-100">
      <RevenueBar refreshKey={refreshKey} showMetrics={showMetrics} />

      <div className="flex flex-1 flex-col">{children}</div>

      <footer className={`mt-auto border-t border-zinc-200/80 bg-white/75 backdrop-blur-md dark:border-white/10 dark:bg-[#090f0d]/80 ${hasMobileDock ? 'pf-mobile-safe-bottom md:pb-0' : ''}`}>
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-6 text-center text-xs text-zinc-600 sm:flex-row sm:text-left dark:text-zinc-400">
          <div className="shrink-0 rounded-2xl bg-white p-2 shadow-xs ring-1 ring-zinc-200/90 dark:ring-white/15">
            <QR size={96} />
          </div>

          <div className="flex flex-1 flex-col gap-1.5">
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Scan to try PactFlow PK on your phone</div>
            <p>AI audits by Google Gemini · secp256r1 (Face ID) verified on-chain via ACP-204 · OpenZeppelin WebAuthn</p>
            <p className="text-zinc-600 dark:text-zinc-400">Testnet only: mainnet via PVARA-licensed partners.</p>
            <div className="mt-1 flex flex-wrap justify-center gap-4 sm:justify-start">
              <Link className="font-semibold text-emerald-700 underline underline-offset-4 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300" href="/compliance">
                Compliance
              </Link>
              <Link className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white" href="/lab">
                Passkey Lab
              </Link>
              <a
                className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                href="https://github.com/obaidullah-miakhil/blockchain"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
              {deployed && (
                <a
                  className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                  href={snowtrace('address', ESCROW!)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Contract on Snowtrace
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

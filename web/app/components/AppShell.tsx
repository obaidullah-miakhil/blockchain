'use client';

import Link from 'next/link';
import { deployed, ESCROW, snowtrace } from '../../lib/client';
import { QR } from './QR';
import { RevenueBar } from './RevenueBar';

/** Clean navigation + minimal QR footer shell shared across all routes. */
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

      <footer
        className={`mt-auto border-t border-zinc-200/80 bg-white/75 backdrop-blur-md dark:border-white/10 dark:bg-[#090f0d]/80 ${
          hasMobileDock ? 'pf-mobile-safe-bottom md:pb-0' : ''
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 text-xs text-zinc-600 sm:flex-row dark:text-zinc-400">
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-xl bg-white p-1.5 shadow-2xs ring-1 ring-zinc-200/90 dark:ring-white/15">
              <QR size={64} />
            </div>
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">PactFlow PK</div>
              <div>Scan to open on mobile</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-5 sm:justify-end">
            <Link className="font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white" href="/">
              Overview
            </Link>
            <Link className="font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300" href="/app">
              App
            </Link>
            <a
              className="font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              href="/PactFlowPK_Project_Manual.pdf"
              target="_blank"
              rel="noreferrer"
            >
              Project Manual
            </a>
            <Link className="font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white" href="/compliance">
              Compliance
            </Link>
            <Link className="font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white" href="/lab">
              Passkey Lab
            </Link>
            {deployed && (
              <a
                className="font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                href={snowtrace('address', ESCROW!)}
                target="_blank"
                rel="noreferrer"
              >
                Contract
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

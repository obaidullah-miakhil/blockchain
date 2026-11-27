'use client';

import { useEffect, useState } from 'react';
import { loadVault, saveVault, type Vault } from '../../lib/client';
import { AppShell } from './AppShell';
import { EscrowFlow } from './EscrowFlow';
import { JudgeGuide } from './JudgeGuide';
import { Ledger } from './Ledger';
import { OpsPanel } from './OpsPanel';
import { Savings } from './Savings';
import { useViewport, type MobilePane } from './ViewportProvider';

const DOCK_ITEMS: { id: MobilePane; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'settle', label: 'Settle' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'compare', label: 'Savings' },
];

/** Adaptive settlement cockpit: 3-column bento on desktop and mobile-first flow dock on phones. */
export function Cockpit() {
  const [vault, setVaultState] = useState<Vault | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const { mobilePane, setMobilePane } = useViewport();

  useEffect(() => {
    // localStorage is only available in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVaultState(loadVault());
    setLoaded(true);
  }, []);

  const setVault = (v: Vault | null) => {
    setVaultState(v);
    saveVault(v);
  };

  const showSettle = mobilePane === 'all' || mobilePane === 'settle';
  const showLedger = mobilePane === 'all' || mobilePane === 'ledger';
  const showCompare = mobilePane === 'all' || mobilePane === 'compare';

  return (
    <AppShell refreshKey={refreshKey} showMetrics={true} hasMobileDock={true}>
      <OpsPanel />
      <JudgeGuide />

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Desktop left / Mobile bottom: fee comparison & unit economics studio */}
        <div className={`order-3 md:col-span-2 xl:col-span-1 xl:order-1 ${showCompare ? 'block' : 'hidden md:block'}`}>
          <Savings />
        </div>

        {/* Desktop center / Mobile top priority: biometric settlement engine */}
        <div className={`order-1 xl:order-2 ${showSettle ? 'block' : 'hidden md:block'}`}>
          {loaded ? (
            <EscrowFlow
              vault={vault}
              setVault={setVault}
              onChange={() => setRefreshKey((k) => k + 1)}
              onJumpToLedger={() => setMobilePane('ledger')}
            />
          ) : (
            <section
              className="rounded-2xl border border-zinc-200/90 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95"
              aria-busy="true"
              aria-label="Loading escrow panel"
            >
              <div className="mb-4 h-9 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/5" />
              <div className="space-y-3">
                <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100 dark:bg-white/5" />
                <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/5" />
                <div className="h-11 animate-pulse rounded-xl bg-emerald-100/70 dark:bg-emerald-950/40" />
              </div>
            </section>
          )}
        </div>

        {/* Desktop right / Mobile second: live escrow feed & Face ID actions */}
        <div className={`order-2 xl:order-3 ${showLedger ? 'block' : 'hidden md:block'}`}>
          <Ledger vault={vault} refreshKey={refreshKey} onChange={() => setRefreshKey((k) => k + 1)} />
        </div>
      </main>

      {/* Thumb-friendly floating mobile bottom workspace dock */}
      <nav
        aria-label="Mobile workspace switcher"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border border-zinc-200/90 bg-white/90 p-1.5 shadow-lg shadow-zinc-900/10 backdrop-blur-xl md:hidden dark:border-white/15 dark:bg-[#0d1513]/92 dark:shadow-black/40"
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {DOCK_ITEMS.map((item) => {
          const active = mobilePane === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobilePane(item.id)}
              aria-pressed={active}
              className={`flex-1 cursor-pointer rounded-xl py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                  : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </AppShell>
  );
}

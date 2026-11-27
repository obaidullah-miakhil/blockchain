'use client';
// The stage cockpit (Phase 8): revenue on top, savings left, escrow flow centre, ledger right.
import { useEffect, useState } from 'react';
import { loadVault, saveVault, type Vault } from '../../lib/client';
import { EscrowFlow } from './EscrowFlow';
import { Ledger } from './Ledger';
import { RevenueBar } from './RevenueBar';
import { Savings } from './Savings';

export function Cockpit() {
  const [vault, setVaultState] = useState<Vault | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // localStorage is only available in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVaultState(loadVault());
    setLoaded(true);
  }, []);

  const setVault = (v: Vault | null) => { setVaultState(v); saveVault(v); };

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <RevenueBar />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <Savings />
        {loaded ? <EscrowFlow vault={vault} setVault={setVault} onChange={() => setRefreshKey((k) => k + 1)} /> : <div />}
        <Ledger vault={vault} refreshKey={refreshKey} />
      </main>
      <footer className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
        Built with Gemini + Google Antigravity · secp256r1 verified on-chain via ACP-204 · Testnet only: mainnet via PVARA-licensed partners ·{' '}
        <a className="underline" href="https://github.com/obaidullah-miakhil/blockchain" target="_blank" rel="noreferrer">GitHub</a>
      </footer>
    </div>
  );
}

'use client';
// The stage cockpit (Phase 8): revenue on top, savings left, escrow flow centre, ledger right.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { deployed, ESCROW, loadVault, saveVault, snowtrace, type Vault } from '../../lib/client';
import { EscrowFlow } from './EscrowFlow';
import { JudgeGuide } from './JudgeGuide';
import { OpsPanel } from './OpsPanel';
import { QR } from './QR';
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
      <OpsPanel />
      <JudgeGuide />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <Savings />
        {loaded ? <EscrowFlow vault={vault} setVault={setVault} onChange={() => setRefreshKey((k) => k + 1)} /> : <div />}
        <Ledger vault={vault} refreshKey={refreshKey} />
      </main>
      <footer className="border-t border-zinc-200 px-4 py-5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <QR />
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">Scan to try PactFlow PK on your phone</span>
            <span>AI audits by Google Gemini · secp256r1 (Face ID) verified on-chain via ACP-204 · OpenZeppelin WebAuthn</span>
            <span>Testnet only: mainnet via PVARA-licensed partners.</span>
            <span className="flex flex-wrap justify-center gap-3 sm:justify-start">
              <Link className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300" href="/compliance">Compliance</Link>
              <a className="font-medium text-zinc-700 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white" href="https://github.com/obaidullah-miakhil/blockchain" target="_blank" rel="noreferrer">GitHub</a>
              {deployed && <a className="font-medium text-zinc-700 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white" href={snowtrace('address', ESCROW!)} target="_blank" rel="noreferrer">Contract on Snowtrace</a>}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

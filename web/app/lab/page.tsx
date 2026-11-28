'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Hex } from 'viem';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, loadVault, pc, saveVault, type Vault } from '../../lib/client';
import { enrollPasskey, serializeAuth, signChallenge } from '../../lib/webauthn';
import { AppShell } from '../components/AppShell';

const btn =
  'cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400';
const secondaryBtn =
  'cursor-pointer rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/12';
const field =
  'rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-600 dark:border-white/15 dark:bg-white/[0.05] dark:text-zinc-100 dark:focus:border-emerald-400';

/** Biometric WebAuthn secp256r1 passkey workbench wrapped inside the unified AppShell. */
export default function Lab() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [challenge, setChallenge] = useState<string>('0x' + '11'.repeat(32));
  const [escrowId, setEscrowId] = useState('1');
  const [out, setOut] = useState<string>('');
  const [host, setHost] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVault(loadVault());
    setHost(location.hostname);
  }, []);

  const log = (label: string, v: unknown) =>
    setOut(`${label}\n${JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x), 2)}`);
  const guard = async (label: string, f: () => Promise<unknown>) => {
    try {
      log(label, await f());
    } catch (e) {
      setOut(`${label} failed: ${(e as Error).message}`);
    }
  };

  return (
    <AppShell showMetrics={false}>
      <main className="pf-enter mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-8 text-sm">
        <div className="rounded-2xl border border-zinc-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-emerald-300 dark:hover:bg-white/10"
            >
              ← Back to Cockpit
            </Link>
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-mono text-xs text-zinc-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300">
              rpId: {host || '…'}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">Passkey lab</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Host: <code className="font-mono">{host}</code>. Passkeys are bound to this hostname — enrol on the production domain.
          </p>
          <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-zinc-800 dark:border-emerald-400/20 dark:bg-emerald-950/25 dark:text-zinc-200">
            <b className="text-emerald-800 dark:text-emerald-300">Optional developer check:</b> Test how your Face ID / Touch ID creates cryptographic signatures locally. No real transaction or money moves on this page.
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
          <div className="flex flex-col gap-4">
            <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-white">1. Enrol hardware P-256 key</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${vault ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-400'}`}>
                  {vault ? 'Enrolled' : 'Not enrolled'}
                </span>
              </div>
              <button
                type="button"
                className={btn}
                onClick={() =>
                  guard('Enrolled', async () => {
                    const k = await enrollPasskey('PactFlow lab');
                    const v = { credentialId: k.credentialId, x: k.x, y: k.y, escrowIds: vault?.escrowIds ?? [] };
                    saveVault(v);
                    setVault(v);
                    return { x: k.x, y: k.y, credentialId: k.credentialId };
                  })
                }
              >
                Enrol
              </button>
              {vault && (
                <div className="mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 break-all font-mono text-xs text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
                  <div>x {vault.x}</div>
                  <div className="mt-1">y {vault.y}</div>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
              <h2 className="mb-3 text-sm font-bold text-zinc-900 dark:text-white">2. Sign raw 32-byte challenge</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  aria-label="Hex challenge"
                  className={`${field} flex-1`}
                  value={challenge}
                  onChange={(e) => setChallenge(e.target.value)}
                />
                <button
                  type="button"
                  className={secondaryBtn}
                  disabled={!vault}
                  onClick={() =>
                    guard('WebAuthnAuth', async () => serializeAuth(await signChallenge(challenge as Hex, vault!.credentialId)))
                  }
                >
                  Sign 0x…
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
              <h2 className="mb-3 text-sm font-bold text-zinc-900 dark:text-white">3. Simulate on-chain ACP-204 release</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label="Escrow ID"
                  className={`${field} w-28`}
                  value={escrowId}
                  onChange={(e) => setEscrowId(e.target.value.replace(/\D/g, ''))}
                />
                <button
                  type="button"
                  className={btn}
                  disabled={!vault || !deployed || !escrowId}
                  onClick={() =>
                    guard('simulateContract(releaseWithPasskey) OK', async () => {
                      const id = BigInt(escrowId);
                      const ch = await pc.readContract({ address: ESCROW!, abi: escrowAbi, functionName: 'releaseChallenge', args: [id] });
                      const auth = await signChallenge(ch, vault!.credentialId);
                      await pc.simulateContract({
                        account: '0x0000000000000000000000000000000000000001',
                        address: ESCROW!,
                        abi: escrowAbi,
                        functionName: 'releaseWithPasskey',
                        args: [id, auth],
                      });
                      return { escrowId, challenge: ch, auth: serializeAuth(auth) };
                    })
                  }
                >
                  Simulate release
                </button>
              </div>
              {!deployed && <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-300">Simulate needs NEXT_PUBLIC_ESCROW_ADDRESS (after Phase 4).</p>}
            </section>
          </div>

          <section className="flex flex-col rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0e1513]/95">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Diagnostic output</h2>
              {out && (
                <button
                  type="button"
                  onClick={() => setOut('')}
                  className="cursor-pointer text-xs font-medium text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
            <pre
              aria-live="polite"
              className="min-h-64 flex-1 overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-zinc-200/80 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 dark:border-white/10"
            >
              {out || '// Run Enrol, Sign, or Simulate release to inspect cryptographic payloads here.'}
            </pre>
          </section>
        </div>
      </main>
    </AppShell>
  );
}

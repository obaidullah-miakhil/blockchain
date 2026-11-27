'use client';
// /lab (Phase 6 step 3): Enrol → Sign → Simulate release against Fuji. Used to pass Gate 6 on real devices.
import { useEffect, useState } from 'react';
import type { Hex } from 'viem';
import { escrowAbi } from '../../lib/abi';
import { deployed, ESCROW, loadVault, pc, saveVault, type Vault } from '../../lib/client';
import { enrollPasskey, serializeAuth, signChallenge } from '../../lib/webauthn';

const btn = 'rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900';

export default function Lab() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [challenge, setChallenge] = useState<string>('0x' + '11'.repeat(32));
  const [escrowId, setEscrowId] = useState('1');
  const [out, setOut] = useState<string>('');
  const [host, setHost] = useState('');

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setVault(loadVault()); setHost(location.hostname); }, []);

  const log = (label: string, v: unknown) =>
    setOut(`${label}\n${JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x), 2)}`);
  const guard = async (label: string, f: () => Promise<unknown>) => {
    try { log(label, await f()); } catch (e) { setOut(`${label} failed: ${(e as Error).message}`); }
  };

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6 text-sm">
      <h1 className="text-xl font-bold">Passkey lab</h1>
      <p className="text-zinc-500">
        Host: <code>{host}</code>. Passkeys are bound to this hostname — enrol on the production domain.
      </p>

      <button type="button" className={btn} onClick={() => guard('Enrolled', async () => {
        const k = await enrollPasskey('PactFlow lab');
        const v = { credentialId: k.credentialId, x: k.x, y: k.y, escrowIds: vault?.escrowIds ?? [] };
        saveVault(v); setVault(v);
        return { x: k.x, y: k.y, credentialId: k.credentialId };
      })}>Enrol</button>
      {vault && <p className="break-all font-mono text-xs">x {vault.x}<br />y {vault.y}</p>}

      <div className="flex gap-2">
        <input aria-label="Hex challenge" className="flex-1 rounded border border-zinc-300 px-2 font-mono text-xs dark:border-zinc-700" value={challenge} onChange={(e) => setChallenge(e.target.value)} />
        <button type="button" className={btn} disabled={!vault} onClick={() => guard('WebAuthnAuth', async () =>
          serializeAuth(await signChallenge(challenge as Hex, vault!.credentialId)))}>Sign 0x…</button>
      </div>

      <div className="flex gap-2">
        <input aria-label="Escrow ID" className="w-24 rounded border border-zinc-300 px-2 dark:border-zinc-700" value={escrowId} onChange={(e) => setEscrowId(e.target.value.replace(/\D/g, ''))} />
        <button type="button" className={btn} disabled={!vault || !deployed || !escrowId} onClick={() => guard('simulateContract(releaseWithPasskey) OK', async () => {
          const id = BigInt(escrowId);
          const ch = await pc.readContract({ address: ESCROW!, abi: escrowAbi, functionName: 'releaseChallenge', args: [id] });
          const auth = await signChallenge(ch, vault!.credentialId);
          await pc.simulateContract({
            account: '0x0000000000000000000000000000000000000001', address: ESCROW!, abi: escrowAbi,
            functionName: 'releaseWithPasskey', args: [id, auth],
          });
          return { escrowId, challenge: ch, auth: serializeAuth(auth) };
        })}>Simulate release</button>
      </div>
      {!deployed && <p className="text-amber-600">Simulate needs NEXT_PUBLIC_ESCROW_ADDRESS (after Phase 4).</p>}

      <pre aria-live="polite" className="min-h-24 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-zinc-100 p-3 font-mono text-xs dark:bg-zinc-900">{out}</pre>
    </main>
  );
}

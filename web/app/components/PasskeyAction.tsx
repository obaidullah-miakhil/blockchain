'use client';
// Client passkey actions (Phase 7.3): read the on-chain challenge → Face ID → gas-sponsored relay.
import { useState } from 'react';
import type { Hex } from 'viem';
import { escrowAbi } from '../../lib/abi';
import { ESCROW, pc } from '../../lib/client';
import { serializeAuth, signChallenge } from '../../lib/webauthn';

export type Action = 'release' | 'dispute' | 'refund';

const LABEL: Record<Action, string> = {
  release: 'Release payment with Face ID',
  dispute: 'Dispute',
  refund: 'Refund',
};
const STYLE: Record<Action, string> = {
  release: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  dispute: 'bg-amber-500 hover:bg-amber-600 text-white',
  refund: 'bg-zinc-600 hover:bg-zinc-700 text-white',
};

function readChallenge(action: Action, id: bigint): Promise<Hex> {
  const base = { address: ESCROW as Hex, abi: escrowAbi, args: [id] } as const;
  if (action === 'release') return pc.readContract({ ...base, functionName: 'releaseChallenge' });
  if (action === 'dispute') return pc.readContract({ ...base, functionName: 'disputeChallenge' });
  return pc.readContract({ ...base, functionName: 'refundChallenge' });
}

export function PasskeyAction({
  action, id, credentialId, compact, onDone,
}: {
  action: Action; id: bigint; credentialId: Hex; compact?: boolean;
  onDone?: (r: { hash: string; explorer: string; seconds: number }) => void;
}) {
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ explorer: string; seconds: number } | null>(null);

  async function run() {
    setError(null); setDone(null);
    try {
      setStep('Reading challenge…');
      const challenge = await readChallenge(action, id);
      setStep('Waiting for Face ID…');
      const auth = await signChallenge(challenge, credentialId); // ← Face ID / Touch ID
      setStep('Relaying…');
      const t0 = performance.now();
      const r = await fetch('/api/relay', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fn: `${action}WithPasskey`, escrowId: id.toString(), auth: serializeAuth(auth) }),
      });
      const j = (await r.json()) as { ok: boolean; hash: string; explorer: string; error?: string };
      if (!j.ok) throw new Error(j.error ?? 'relay failed');
      const seconds = (performance.now() - t0) / 1000;
      setDone({ explorer: j.explorer, seconds });
      onDone?.({ hash: j.hash, explorer: j.explorer, seconds });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStep(null);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={!!step}
        className={`cursor-pointer rounded-lg font-semibold shadow-xs disabled:cursor-not-allowed disabled:opacity-60 ${STYLE[action]} ${compact ? 'px-2.5 py-1 text-xs' : 'px-5 py-3'}`}
      >
        {step ?? LABEL[action]}
      </button>
      {step && (
        <div role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>1. Challenge → 2. Face ID → 3. Relay · <span className="font-medium">{step}</span></span>
        </div>
      )}
      {done && (
        <div role="status" aria-live="polite">
          <a href={done.explorer} target="_blank" rel="noreferrer" className="text-xs text-emerald-700 underline dark:text-emerald-400">
            Confirmed in {done.seconds.toFixed(1)} s · Snowtrace ↗
          </a>
        </div>
      )}
      {error && <span role="alert" aria-live="polite" className="max-w-xs text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}

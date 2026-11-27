// web/app/api/health/route.ts — status for the pre-warm panel (?ops=1) and judging-week monitoring (playbook P9).
// GET /api/health           → RPC, balances, contract state, GitHub quota (no Gemini quota used)
// GET /api/health?deep=1    → also asks Gemini for a one-word reply and times it
// Public by design: shows addresses and balances only, never keys.
import { GoogleGenAI } from '@google/genai';
import { formatEther, formatUnits } from 'viem';
import { escrowAbi } from '../../../lib/abi';
import { AUDITOR_MODELS } from '../../../lib/auditor';
import { auditorWallet, ESCROW, publicClient, relayerWallet, TUSDC } from '../../../lib/chain';

export const maxDuration = 30;
const MIN_RELAYER_AVAX = Number(process.env.MIN_RELAYER_AVAX ?? 0.05);

type Check = { ok: boolean; ms: number; detail: string };

async function timed(f: () => Promise<string>): Promise<Check> {
  const t0 = Date.now();
  try {
    const detail = await f();
    return { ok: true, ms: Date.now() - t0, detail };
  } catch (e) {
    return { ok: false, ms: Date.now() - t0, detail: (e as Error).message.split('\n')[0].slice(0, 200) };
  }
}

export async function GET(req: Request) {
  const deep = new URL(req.url).searchParams.get('deep') === '1';
  const relayer = relayerWallet().account.address;
  const auditor = auditorWallet().account.address;
  const base = { address: ESCROW, abi: escrowAbi } as const;

  const [rpc, relayerBal, auditorBal, contract, github, gemini] = await Promise.all([
    timed(async () => `block ${await publicClient.getBlockNumber()}`),
    timed(async () => {
      const avax = Number(formatEther(await publicClient.getBalance({ address: relayer })));
      if (avax < MIN_RELAYER_AVAX) throw new Error(`${avax.toFixed(4)} AVAX — below ${MIN_RELAYER_AVAX}, top up ${relayer}`);
      return `${avax.toFixed(4)} AVAX (${relayer})`;
    }),
    timed(async () => `${Number(formatEther(await publicClient.getBalance({ address: auditor }))).toFixed(4)} AVAX (${auditor})`),
    timed(async () => {
      const [reserve, next, revenue] = await Promise.all([
        publicClient.readContract({ ...base, functionName: 'yieldReserve', args: [TUSDC] }),
        publicClient.readContract({ ...base, functionName: 'nextEscrowId' }),
        publicClient.readContract({ ...base, functionName: 'totalProtocolRevenue' }),
      ]);
      return `yield reserve $${formatUnits(reserve, 6)} · ${next} escrows · revenue $${formatUnits(revenue, 6)}`;
    }),
    timed(async () => {
      const r = await fetch('https://api.github.com/rate_limit', {
        headers: process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {},
      });
      if (!r.ok) throw new Error(`GitHub ${r.status}`);
      const { rate } = (await r.json()) as { rate: { remaining: number; limit: number } };
      if (rate.remaining < 10) throw new Error(`only ${rate.remaining}/${rate.limit} requests left this hour`);
      return `${rate.remaining}/${rate.limit} requests left${process.env.GITHUB_TOKEN ? '' : ' (no token)'}`;
    }),
    deep
      ? timed(async () => {
          const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
          const r = await Promise.race([
            ai.models.generateContent({ model: AUDITOR_MODELS[0], contents: 'Reply with the single word OK' }),
            new Promise<never>((_, rej) => setTimeout(() => rej(new Error('no reply within 15 s')), 15_000)),
          ]);
          return `${AUDITOR_MODELS[0]} replied "${(r.text ?? '').trim().slice(0, 20)}"`;
        })
      : Promise.resolve({ ok: !!process.env.GEMINI_API_KEY, ms: 0, detail: `configured: ${AUDITOR_MODELS.join(', ')} (add ?deep=1 to ping)` }),
  ]);

  const checks = { rpc, relayer: relayerBal, auditor: auditorBal, contract, github, gemini };
  const ok = rpc.ok && relayerBal.ok && contract.ok && gemini.ok;
  return Response.json({ ok, checks, escrow: ESCROW, at: new Date().toISOString() }, { status: ok ? 200 : 503 });
}

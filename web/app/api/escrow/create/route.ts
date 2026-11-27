// web/app/api/escrow/create/route.ts — sponsored demo escrow: mints test USDC and funds it for the client's passkey
import { decodeEventLog, keccak256, maxUint256, parseEther, parseUnits, toHex, type Hex } from 'viem';
import { escrowAbi, usdcAbi } from '../../../../lib/abi';
import { ESCROW, TUSDC, publicClient, relayerWallet, snowtrace } from '../../../../lib/chain';

// Budget guard (playbook P9 step 3): protect the gas sponsor during the judging week.
// The per-visitor count lives in memory, so on serverless it is best-effort per instance.
const MIN_RELAYER_AVAX = process.env.MIN_RELAYER_AVAX ?? '0.05';
const MAX_PER_IP_PER_DAY = Number(process.env.MAX_ESCROWS_PER_IP_PER_DAY ?? 5);
const created = new Map<string, number>();
const SHARED = process.env.NEXT_PUBLIC_PRESEED_ESCROW_ID ? ` Watch the shared demo escrow #${process.env.NEXT_PUBLIC_PRESEED_ESCROW_ID} in the ledger instead.` : '';

// Serialize relayer tx sequences in-process so concurrent creates don't race on allowance, nonce, or simulated IDs.
let txQueue: Promise<void> = Promise.resolve();
function withTxLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = txQueue.then(fn, fn);
  txQueue = next.then(() => undefined, () => undefined);
  return next;
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const quotaKey = `${ip}:${new Date().toISOString().slice(0, 10)}`;
  if ((created.get(quotaKey) ?? 0) >= MAX_PER_IP_PER_DAY)
    return Response.json({ ok: false, error: `Daily limit reached (${MAX_PER_IP_PER_DAY} demo escrows per visitor).${SHARED}` }, { status: 429 });
  const b = (await req.json()) as { amountUsd: number; spec: string; x: Hex; y: Hex; yieldOn?: boolean; days?: number };
  if (!(b.amountUsd >= 10 && b.amountUsd <= 10_000)) return Response.json({ ok: false, error: 'amount must be $10–$10,000' }, { status: 400 });
  const days = b.days ?? 14;
  if (!(days > 0 && days <= 365)) return Response.json({ ok: false, error: 'deadline must be between 0 and 365 days' }, { status: 400 });
  const amount = parseUnits(String(b.amountUsd), 6);
  const wallet = relayerWallet();
  const me = wallet.account.address;
  if ((await publicClient.getBalance({ address: me })) < parseEther(MIN_RELAYER_AVAX))
    return Response.json({ ok: false, error: `The demo gas sponsor is low on test AVAX, so new escrows are paused.${SHARED}` }, { status: 503 });
  try {
    return await withTxLock(async () => {
      if ((created.get(quotaKey) ?? 0) >= MAX_PER_IP_PER_DAY)
        return Response.json({ ok: false, error: `Daily limit reached (${MAX_PER_IP_PER_DAY} demo escrows per visitor).${SHARED}` }, { status: 429 });
      const go = async (address: Hex, abi: typeof usdcAbi | typeof escrowAbi, functionName: string, args: unknown[]) => {
        const { request, result } = await publicClient.simulateContract({ account: wallet.account, address, abi, functionName, args } as never);
        const hash = await wallet.writeContract(request as never);
        const rc = await publicClient.waitForTransactionReceipt({ hash });
        if (rc.status !== 'success') throw new Error(`${functionName} reverted (${hash})`);
        return { hash, rc, result: result as unknown };
      };
      await go(TUSDC, usdcAbi, 'faucet', [me, amount]);                // testnet stand-in for the client's USDC deposit
      const allowance = await publicClient.readContract({ address: TUSDC, abi: usdcAbi, functionName: 'allowance', args: [me, ESCROW] });
      if (allowance < amount) await go(TUSDC, usdcAbi, 'approve', [ESCROW, maxUint256]);
      const deadline = BigInt(Math.floor(Date.now() / 1000) + Math.round(days * 86400)); // whole seconds: fractional days are allowed
      const { hash, rc, result } = await go(ESCROW, escrowAbi, 'createEscrow', [
        process.env.DEMO_FREELANCER_ADDRESS as Hex, process.env.DEMO_CLIENT_REFUND_ADDRESS as Hex, TUSDC, amount,
        keccak256(toHex(b.spec)), b.x, b.y, deadline, b.yieldOn ?? true,
      ]);
      let escrowId = String(result);
      for (const log of rc.logs) {
        try {
          const ev = decodeEventLog({ abi: escrowAbi, data: log.data, topics: log.topics });
          if (ev.eventName === 'EscrowFunded') { escrowId = ev.args.id.toString(); break; }
        } catch { /* non-escrow log */ }
      }
      created.set(quotaKey, (created.get(quotaKey) ?? 0) + 1);
      return Response.json({ ok: true, escrowId, hash, explorer: snowtrace('tx', hash) });
    });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message.split('\n')[0] }, { status: 400 });
  }
}

// web/app/api/relay/route.ts — gas sponsor for client passkey actions (release / dispute / refund).
// Safe by construction: each WebAuthn challenge binds contract, chain, escrow, action, payee and amount.
import type { Hex } from 'viem';
import { escrowAbi } from '../../../lib/abi';
import { ESCROW, publicClient, relayerWallet, snowtrace } from '../../../lib/chain';

const ALLOWED = new Set(['releaseWithPasskey', 'disputeWithPasskey', 'refundWithPasskey'] as const);
type Fn = 'releaseWithPasskey' | 'disputeWithPasskey' | 'refundWithPasskey';
type AuthJson = { r: Hex; s: Hex; challengeIndex: string; typeIndex: string; authenticatorData: Hex; clientDataJSON: string };
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 60_000);
  if (recent.length >= 10) return Response.json({ ok: false, error: 'rate limited' }, { status: 429 });
  hits.set(ip, [...recent, Date.now()]);

  const { fn, escrowId, auth } = (await req.json()) as { fn: Fn; escrowId: string; auth: AuthJson };
  if (!ALLOWED.has(fn)) return Response.json({ ok: false, error: 'not relayable' }, { status: 400 });
  const webAuthn = { ...auth, challengeIndex: BigInt(auth.challengeIndex), typeIndex: BigInt(auth.typeIndex) };
  const wallet = relayerWallet();
  try {
    const { request } = await publicClient.simulateContract({
      account: wallet.account, address: ESCROW, abi: escrowAbi, functionName: fn, args: [BigInt(escrowId), webAuthn],
    }); // invalid signatures fail here and cost us nothing
    const hash = await wallet.writeContract(request);
    const rc = await publicClient.waitForTransactionReceipt({ hash });
    return Response.json({ ok: rc.status === 'success', hash, explorer: snowtrace('tx', hash) });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message.split('\n')[0] }, { status: 400 });
  }
}

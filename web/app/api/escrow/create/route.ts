// web/app/api/escrow/create/route.ts — sponsored demo escrow: mints test USDC and funds it for the client's passkey
import { keccak256, parseUnits, toHex, type Hex } from 'viem';
import { escrowAbi, usdcAbi } from '../../../../lib/abi';
import { ESCROW, TUSDC, publicClient, relayerWallet, snowtrace } from '../../../../lib/chain';

export async function POST(req: Request) {
  const b = (await req.json()) as { amountUsd: number; spec: string; x: Hex; y: Hex; yieldOn?: boolean; days?: number };
  if (!(b.amountUsd >= 10 && b.amountUsd <= 10_000)) return Response.json({ ok: false, error: 'amount must be $10–$10,000' }, { status: 400 });
  const amount = parseUnits(String(b.amountUsd), 6);
  const wallet = relayerWallet();
  const me = wallet.account.address;
  try {
    const go = async (address: Hex, abi: typeof usdcAbi | typeof escrowAbi, functionName: string, args: unknown[]) => {
      const { request, result } = await publicClient.simulateContract({ account: wallet.account, address, abi, functionName, args } as never);
      const hash = await wallet.writeContract(request as never);
      await publicClient.waitForTransactionReceipt({ hash });
      return { hash, result: result as unknown };
    };
    await go(TUSDC, usdcAbi, 'faucet', [me, amount]);                // testnet stand-in for the client's USDC deposit
    await go(TUSDC, usdcAbi, 'approve', [ESCROW, amount]);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + (b.days ?? 14) * 86400);
    const { hash, result } = await go(ESCROW, escrowAbi, 'createEscrow', [
      process.env.DEMO_FREELANCER_ADDRESS as Hex, process.env.DEMO_CLIENT_REFUND_ADDRESS as Hex, TUSDC, amount,
      keccak256(toHex(b.spec)), b.x, b.y, deadline, b.yieldOn ?? true,
    ]);
    return Response.json({ ok: true, escrowId: String(result), hash, explorer: snowtrace('tx', hash) });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message.split('\n')[0] }, { status: 400 });
  }
}

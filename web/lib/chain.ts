// web/lib/chain.ts — server-side chain access (never import from client components)
import { createPublicClient, createWalletClient, fallback, http, nonceManager, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { avalancheFuji } from 'viem/chains';

export const transport = fallback([
  http(process.env.FUJI_RPC_PRIMARY ?? 'https://api.avax-test.network/ext/bc/C/rpc'),
  http('https://avalanche-fuji-c-chain-rpc.publicnode.com'),
  ...(process.env.FUJI_RPC_BACKUP ? [http(process.env.FUJI_RPC_BACKUP)] : []),
]);

export const publicClient = createPublicClient({ chain: avalancheFuji, transport });

const wallet = (pk: string | undefined) =>
  createWalletClient({ chain: avalancheFuji, transport, account: privateKeyToAccount(pk as Hex, { nonceManager }) });

export const auditorWallet = () => wallet(process.env.AUDITOR_PRIVATE_KEY);  // may only call recordAudit
export const relayerWallet = () => wallet(process.env.RELAYER_PRIVATE_KEY);  // sponsors gas + demo funding

export const ESCROW = process.env.NEXT_PUBLIC_ESCROW_ADDRESS as Hex;
export const TUSDC = process.env.NEXT_PUBLIC_TUSDC_ADDRESS as Hex;
export const snowtrace = (kind: 'tx' | 'address', v: string) => `https://testnet.snowtrace.io/${kind}/${v}`;

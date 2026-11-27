// web/lib/client.ts — browser-side chain reads and local passkey vault (safe to import from client components)
import { createPublicClient, fallback, http, type Hex } from 'viem';
import { avalancheFuji } from 'viem/chains';

export const ESCROW = process.env.NEXT_PUBLIC_ESCROW_ADDRESS as Hex | undefined;
export const TUSDC = process.env.NEXT_PUBLIC_TUSDC_ADDRESS as Hex | undefined;
export const deployed = Boolean(ESCROW && /^0x[0-9a-fA-F]{40}$/.test(ESCROW));

export const pc = createPublicClient({
  chain: avalancheFuji,
  transport: fallback([
    // NEXT_PUBLIC_RPC_URL points the browser at a local anvil for dummy-money testing (scripts/local-chain.sh)
    ...(process.env.NEXT_PUBLIC_RPC_URL ? [http(process.env.NEXT_PUBLIC_RPC_URL)] : []),
    http('https://api.avax-test.network/ext/bc/C/rpc'),
    http('https://avalanche-fuji-c-chain-rpc.publicnode.com'),
  ]),
});

export const snowtrace = (kind: 'tx' | 'address', v: string) => `https://testnet.snowtrace.io/${kind}/${v}`;

export const STATUS = ['None', 'Funded', 'AuditPassed', 'Released', 'Disputed', 'Refunded', 'Resolved'] as const;

/** 6-decimal USDC units → "$1,234.56" */
export const fmtUsd = (v: bigint, digits = 2) =>
  (Number(v) / 1e6).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits });

export const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`;

/** The client's passkey public key + the escrows it funded, kept in this browser only. */
export type Vault = { credentialId: Hex; x: Hex; y: Hex; escrowIds: string[] };
const KEY = 'pactflow.vault.v1';

export function loadVault(): Vault | null {
  try {
    const s = localStorage.getItem(KEY);
    return s ? (JSON.parse(s) as Vault) : null;
  } catch {
    return null;
  }
}

export function saveVault(v: Vault | null) {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked (private mode): the session still works until reload */
  }
}

/** POST JSON and throw on { ok: false }. */
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))) as { ok: boolean; error?: string };
  if (!j.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j as T;
}

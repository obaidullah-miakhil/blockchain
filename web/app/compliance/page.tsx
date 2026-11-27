// /compliance — the compliance one-pager (playbook P9 step 5). Linked from the footer and README.
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Compliance · PactFlow PK', description: 'Testnet status and mainnet compliance path for PactFlow PK.' };

const ESCROW = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;

export default function Compliance() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
      <div>
        <Link href="/" className="text-xs text-emerald-700 underline dark:text-emerald-400">← Back to PactFlow PK</Link>
        <h1 className="mt-2 text-2xl font-bold">Compliance one-pager</h1>
        <p className="text-zinc-500">Last updated November 27, 2026</p>
      </div>

      <section>
        <h2 className="mb-1 text-base font-semibold">Today: testnet only</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>PactFlow PK runs on the Avalanche Fuji <b>testnet</b>. No real money is involved.</li>
          <li>Escrows hold <b>tUSDC</b>, a test token with no value that anyone can mint from a capped faucet.</li>
          <li>Gas is paid with free test AVAX by our sponsor wallet; users never buy or hold crypto.</li>
          {ESCROW && <li>The escrow contract is public and verified: <a className="underline" href={`https://testnet.snowtrace.io/address/${ESCROW}`}>{ESCROW}</a>.</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Mainnet path: only through licensed partners</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Pakistan’s Virtual Assets Act 2026 gives the Pakistan Virtual Assets Regulatory Authority (PVARA) statutory status to license and supervise virtual-asset service providers.</li>
          <li>PVARA has said that any pilot or partnership involving virtual assets needs <b>prior regulatory authorisation</b>. We will not launch on mainnet without it: either through PVARA’s regulatory process or sandbox, or with a PVARA-licensed partner.</li>
          <li><b>PKR conversion</b> (USDC → rupees) will happen only through PVARA-licensed providers. PactFlow does not convert currency itself.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Audit trail for every milestone</h2>
        <p>Each escrow keeps an on-chain record that helps with export-income documentation:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>the hash of the agreed spec (when the client funds),</li>
          <li>the SHA-256 of the exact pull request the AI audited, and the hash of its scorecard,</li>
          <li>the transaction hashes of funding, the verdict, and the release, dispute or refund.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Who controls the money</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>The smart contract holds funds. The AI auditor key can only record a verdict; it cannot move money anywhere.</li>
          <li>From $1,000 up, the client must confirm a release with Face ID even after the AI passes the work.</li>
          <li>The arbiter can only split a disputed escrow between its two parties. After the deadline, an escrow that never passed can be refunded to the client.</li>
          <li>Optional Shariah mode turns off yield on escrowed funds.</li>
        </ul>
      </section>
    </main>
  );
}

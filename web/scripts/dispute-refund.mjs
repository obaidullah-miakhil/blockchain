// Dispute → arbiter split, Shariah mode, and refund-after-deadline through the real UI (virtual passkey).
// Local:  bash scripts/local-chain.sh; npm run dev; node web/scripts/dispute-refund.mjs
// Live:   ENV_FILE=.env.local node web/scripts/dispute-refund.mjs https://pactflow-pk.vercel.app
// Needs ARBITER_PRIVATE_KEY in the env file (resolveDispute is arbiter-only). Uses ~4.5 minutes for the deadline.
import { createRequire } from 'module';
import fs from 'fs';
import { createPublicClient, createWalletClient, http, parseAbi } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { avalancheFuji } from 'viem/chains';

// web/lib/abi.ts is TypeScript; read the frozen ABI's JSON straight out of it.
const escrowAbi = JSON.parse(fs.readFileSync(new URL('../lib/abi.ts', import.meta.url), 'utf8').match(/export const escrowAbi = (\[.*?\]) as const;/s)[1]);

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2] ?? 'http://localhost:3000';
const env = Object.fromEntries(fs.readFileSync(new URL(`../${process.env.ENV_FILE ?? '.env.development.local'}`, import.meta.url), 'utf8')
  .split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => l.split(/=(.*)/s).slice(0, 2)));
const transport = http(env.FUJI_RPC_PRIMARY);
const pc = createPublicClient({ chain: avalancheFuji, transport });
const arbiter = createWalletClient({ chain: avalancheFuji, transport, account: privateKeyToAccount(env.ARBITER_PRIVATE_KEY) });
const E = env.NEXT_PUBLIC_ESCROW_ADDRESS;
const erc20 = parseAbi(['function balanceOf(address) view returns (uint256)']);
const bal = (a) => pc.readContract({ address: env.NEXT_PUBLIC_TUSDC_ADDRESS, abi: erc20, functionName: 'balanceOf', args: [a] });
const esc = (id) => pc.readContract({ address: E, abi: escrowAbi, functionName: 'getEscrow', args: [BigInt(id)] });
const usd = (b) => (Number(b) / 1e6).toFixed(6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log(` ${c ? '✔' : '✘'} ${m}`); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const cdp = await page.context().newCDPSession(page);
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
  protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });

const row = (id) => page.locator('li').filter({ has: page.locator('span', { hasText: new RegExp(`^#${id}$`) }) });
let lastFunded = '';
async function createEscrow(amount, { shariah = false, days = 14 } = {}) {
  await page.getByRole('button', { name: /^client$/i }).click();
  await page.getByLabel('Amount (test USDC)').fill(String(amount));
  await page.getByLabel('Deadline (days)').fill(String(days));
  const box = page.getByLabel(/Shariah mode/);
  if ((await box.isChecked()) !== shariah) await box.click();
  await page.getByRole('button', { name: /^Fund \$/ }).click();
  const line = page.locator('p', { hasText: /funded in/ }).last();
  await page.waitForFunction((prev) => {
    const ps = [...document.querySelectorAll('p')].filter((p) => /funded in/.test(p.textContent ?? ''));
    return ps.length && ps[ps.length - 1].textContent !== prev;
  }, lastFunded, { timeout: 90_000 });
  lastFunded = await line.textContent();
  return lastFunded.match(/#(\d+)/)[1];
}

try {
  await page.goto(BASE);
  const goApp = page.getByRole('link', { name: /go to app/i }).first();
  if (await goApp.count()) await Promise.all([page.waitForURL(/\/app/), goApp.click()]);
  await page.getByRole('button', { name: 'Create my passkey with Face ID' }).click();
  await page.getByRole('button', { name: /^Fund \$/ }).waitFor();

  console.log('1. Shariah mode');
  const s = await createEscrow(300, { shariah: true });
  const e1 = await esc(s);
  ok(e1.yieldOn === false, `escrow #${s} funded with yieldOn=false`);
  await sleep(20_000);
  const y = await pc.readContract({ address: E, abi: escrowAbi, functionName: 'accruedYield', args: [BigInt(s)] });
  ok(y === 0n, `accruedYield after 20 s = $${usd(y)} (Shariah mode accrues nothing)`);

  console.log('2. Dispute with Face ID → arbiter 60/40 split');
  await row(s).getByRole('button', { name: 'Dispute' }).click({ timeout: 30_000 });
  await row(s).getByText(/dispute confirmed in/i).waitFor({ timeout: 90_000 });
  ok((await esc(s)).status === 4, `escrow #${s} status Disputed (client signed with passkey, relayer paid gas)`);
  const [f0, c0, t0] = await Promise.all([bal(env.DEMO_FREELANCER_ADDRESS), bal(env.DEMO_CLIENT_REFUND_ADDRESS), bal(env.TREASURY_ADDRESS)]);
  const { request } = await pc.simulateContract({ account: arbiter.account, address: E, abi: escrowAbi, functionName: 'resolveDispute', args: [BigInt(s), 6000n] });
  const h = await arbiter.writeContract(request);
  await pc.waitForTransactionReceipt({ hash: h });
  console.log(`   arbiter resolveDispute tx ${h}`);
  const [f1, c1, t1] = await Promise.all([bal(env.DEMO_FREELANCER_ADDRESS), bal(env.DEMO_CLIENT_REFUND_ADDRESS), bal(env.TREASURY_ADDRESS)]);
  ok(f1 - f0 === 178_650000n, `freelancer +$${usd(f1 - f0)} (60% of $300 minus 0.75% fee = 178.650000)`);
  ok(c1 - c0 === 120_000000n, `client +$${usd(c1 - c0)} (40% = 120.000000)`);
  ok(t1 - t0 === 1_350000n, `treasury +$${usd(t1 - t0)} (fee only on the freelancer's share = 1.350000)`);
  ok((await esc(s)).status === 6, `escrow #${s} status Resolved`);

  console.log('3. Refund after deadline');
  const r = await createEscrow(100, { days: 0.003 }); // ≈ 4.3 minutes
  const deadline = (await esc(r)).deadline;
  await page.getByRole('button', { name: /^freelancer$/i }).click();
  await page.getByLabel('Escrow #').fill(r);
  await page.getByRole('button', { name: /PR #2/ }).click();
  await page.getByRole('button', { name: 'Submit for AI audit' }).click();
  await page.locator('span', { hasText: /^(PASS|FAIL)$/ }).last().waitFor({ timeout: 90_000 });
  const ar = await esc(r);
  ok(ar.status === 1 && ar.auditCount === 1, `PR #2 → AI FAIL recorded; escrow #${r} stays Funded (1 audit)`);
  await page.getByRole('button', { name: /^client$/i }).click();
  await sleep(6_000);
  ok(await row(r).getByRole('button', { name: 'Refund' }).count() === 0, 'no Refund button before the deadline');
  // Wall clock, not latest block: a local anvil only mines on transactions. +5 s of slack for clock skew.
  while (BigInt(Math.floor(Date.now() / 1000)) < deadline + 5n) await sleep(5_000);
  // Local anvil simulates against the last mined block's timestamp; Fuji produces blocks every couple of seconds.
  if (/127\.0\.0\.1|localhost/.test(env.FUJI_RPC_PRIMARY)) await pc.request({ method: 'evm_mine', params: [] });
  const [c2, a2] = await Promise.all([bal(env.DEMO_CLIENT_REFUND_ADDRESS), bal(env.AUDITOR_ADDRESS)]);
  await row(r).getByRole('button', { name: 'Refund' }).click({ timeout: 60_000 });
  await row(r).getByText(/refund confirmed in/i).waitFor({ timeout: 90_000 });
  const [c3, a3] = await Promise.all([bal(env.DEMO_CLIENT_REFUND_ADDRESS), bal(env.AUDITOR_ADDRESS)]);
  ok(c3 - c2 === 99_500000n, `client refunded $${usd(c3 - c2)} (expect 99.500000)`);
  ok(a3 - a2 === 500000n, `auditor kept $${usd(a3 - a2)} for the one audit`);
  ok((await esc(r)).status === 5, `escrow #${r} status Refunded`);
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) { console.error(e); fail++; await page.screenshot({ path: process.env.SHOT ?? 'dispute-refund.png', fullPage: true }).catch(() => {}); }
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

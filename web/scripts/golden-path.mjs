// Golden-path browser test (Phase 7.4) against the LOCAL dummy-money stack.
// Uses Chromium's virtual WebAuthn authenticator in place of Face ID, so the real passkey code, P-256
// signatures, relayer and contract all run end to end. Prereqs: bash scripts/local-chain.sh; npm run dev.
// Run: node web/scripts/golden-path.mjs [http://localhost:3000]   (needs `playwright` + Chromium installed)
import { createRequire } from 'module';
import { createPublicClient, http, parseAbi } from 'viem';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.argv[2] ?? 'http://localhost:3000';
// ENV_FILE=.env.local + a production URL runs the same checks against the live Fuji deployment.
const env = Object.fromEntries(fs.readFileSync(new URL(`../${process.env.ENV_FILE ?? '.env.development.local'}`, import.meta.url), 'utf8')
  .split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => l.split(/=(.*)/s).slice(0, 2)));
const PR = (n) => `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;
const pc = createPublicClient({ transport: http(env.FUJI_RPC_PRIMARY) });
const erc20 = parseAbi(['function balanceOf(address) view returns (uint256)']);
const bal = (a) => pc.readContract({ address: env.NEXT_PUBLIC_TUSDC_ADDRESS, abi: erc20, functionName: 'balanceOf', args: [a] });
const usd = (b) => (Number(b) / 1e6).toFixed(6);
const gmvAbi = parseAbi(['function totalGmvSettled() view returns (uint256)']);
const gmv = () => pc.readContract({ address: env.NEXT_PUBLIC_ESCROW_ADDRESS, abi: gmvAbi, functionName: 'totalGmvSettled' });

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log(` ${c ? '✔' : '✘'} ${m}`); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const cdp = await page.context().newCDPSession(page);
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
  protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
  isUserVerified: true, automaticPresenceSimulation: true } });

async function createEscrow(amount) {
  await page.getByRole('button', { name: /^client$/i }).click();
  await page.getByLabel('Amount (test USDC)').fill(String(amount));
  await page.getByRole('button', { name: /^Fund \$/ }).click();
  const line = page.locator('p', { hasText: /funded in/ }).last();
  await line.waitFor({ timeout: 60_000 });
  return (await line.innerText()).match(/#(\d+)/)[1];
}
async function audit(id, n) {
  await page.getByRole('button', { name: /^freelancer$/i }).click();
  await page.getByLabel('Escrow #').fill(id);
  await page.getByLabel('GitHub pull request URL').fill(PR(n));
  await page.getByRole('button', { name: 'Submit for AI audit' }).click();
  const verdict = page.locator('span', { hasText: /^(PASS|FAIL)$/ }).last();
  await verdict.waitFor({ timeout: 60_000 });
  const text = await page.locator('section', { has: page.getByRole('button', { name: /^freelancer$/i }) }).innerText();
  const v = await verdict.innerText();
  await page.getByRole('button', { name: /^client$/i }).click(); // reset tab state for the next run
  return { verdict: v, injection: text.includes('INJECTION DETECTED'), text };
}

try {
  const gmv0 = await gmv();
  await page.goto(BASE);
  const goApp = page.getByRole('link', { name: /go to app/i }).first();
  if (await goApp.count()) await Promise.all([page.waitForURL(/\/app/), goApp.click()]);
  console.log('1. Enrol passkey + create $5,000 escrow');
  await page.getByRole('button', { name: 'Create my passkey with Face ID' }).click();
  await page.getByRole('button', { name: /^Fund \$/ }).waitFor();
  ok(true, 'passkey enrolled (virtual authenticator)');
  const big = await createEscrow(5000);
  ok(!!big, `escrow #${big} funded`);

  console.log('2. Freelancer: PR #1 → PASS → AuditPassed (≥ $1,000 waits for Face ID)');
  const a1 = await audit(big, 1);
  ok(a1.verdict === 'PASS', `PR #1 verdict ${a1.verdict}`);
  ok(a1.text.includes('waiting for the client'), 'not auto-released (needs client Face ID)');

  console.log('3. Client: Release with Face ID via relayer');
  const f0 = await bal(env.DEMO_FREELANCER_ADDRESS), t0 = await bal(env.TREASURY_ADDRESS), au0 = await bal(env.AUDITOR_ADDRESS);
  const row = page.locator('li', { hasText: `#${big}` });
  await row.getByRole('button', { name: 'Release payment with Face ID' }).click({ timeout: 20_000 });
  await row.getByText(/release confirmed in/i).waitFor({ timeout: 60_000 });
  ok(/Released/.test(await row.innerText()), `escrow #${big} status Released`);
  const df = (await bal(env.DEMO_FREELANCER_ADDRESS)) - f0, dt = (await bal(env.TREASURY_ADDRESS)) - t0, da = (await bal(env.AUDITOR_ADDRESS)) - au0;
  ok(df === 4962_000000n, `freelancer +$${usd(df)} (expect 4962.000000)`);
  ok(dt >= 37_500000n, `treasury +$${usd(dt)} ($37.50 fee + yield cut)`);
  ok(da === 500000n, `auditor +$${usd(da)} (expect 0.500000)`);

  console.log('4. $200 escrow: PR #3 injection → FAIL, PR #2 → FAIL, PR #1 → auto-release');
  const small = await createEscrow(200);
  const a3 = await audit(small, 3);
  ok(a3.verdict === 'FAIL' && a3.injection, `PR #3 → ${a3.verdict}${a3.injection ? ' + INJECTION DETECTED' : ''}`);
  const a2 = await audit(small, 2);
  ok(a2.verdict === 'FAIL' && /✗[^\n]*tests/i.test(a2.text), `PR #2 → ${a2.verdict} (tests criterion missed)`);
  const f1 = await bal(env.DEMO_FREELANCER_ADDRESS);
  const a1b = await audit(small, 1);
  const got = (await bal(env.DEMO_FREELANCER_ADDRESS)) - f1;
  ok(a1b.verdict === 'PASS' && a1b.text.includes('Released automatically'), 'PR #1 → PASS → released automatically');
  ok(got === 197_000000n, `freelancer +$${usd(got)} (200 − 1.50 fee − 3 audits × $0.50 = 197.000000)`);

  console.log('5. Revenue counters');
  await page.waitForTimeout(3500);
  const bar = await page.locator('header').innerText();
  const gmv1 = await gmv();
  const shown = (Number(gmv1) / 1e6).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  ok(gmv1 - gmv0 === 5200_000000n, `totalGmvSettled grew by ${usd(gmv1 - gmv0)} (expect 5200.000000)`);
  ok(bar.includes(shown), `revenue bar shows live GMV ${shown}`);
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await page.screenshot({ path: process.env.SHOT ?? 'golden-path.png', fullPage: true });
} catch (e) { console.error(e); fail++; await page.screenshot({ path: process.env.SHOT ?? 'golden-path.png', fullPage: true }).catch(() => {}); }
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

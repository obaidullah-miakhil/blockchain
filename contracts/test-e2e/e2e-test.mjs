// PactFlow PK end-to-end test: real P-256 passkey (WebCrypto) + byte-exact WebAuthn payloads on a local anvil EVM.
import { spawn } from 'child_process';
import fs from 'fs';
import { webcrypto as wc, createHash } from 'crypto';
import { createPublicClient, createWalletClient, createTestClient, http, keccak256, toHex, decodeEventLog } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { foundry } from 'viem/chains';
import { spkiToXY, buildAuth, rawToDer, b64url } from './webauthn-lib.mjs';

const art = JSON.parse(fs.readFileSync('artifacts.json'));
const ANVIL = process.env.ANVIL_BIN ?? 'anvil';
const anvil = spawn(ANVIL, ['--port', '8548', '--silent']);
await new Promise((r) => setTimeout(r, 2500));

const transport = http('http://127.0.0.1:8548');
const pub = createPublicClient({ chain: foundry, transport });
const test = createTestClient({ chain: foundry, mode: 'anvil', transport });
const K = [
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
  '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
  '0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a',
];
const W = K.map((k) => createWalletClient({ chain: foundry, transport, account: privateKeyToAccount(k) }));
const [deployer, auditorW, arbiterW, relayer, stranger] = W;
const treasury = '0x00000000000000000000000000000000007ea501';
const freelancer = '0x000000000000000000000000000000000000f00d';
const clientRefund = '0x00000000000000000000000000000000000c11e7';
const usd = (n) => BigInt(Math.round(n * 1e6));
const fmt = (b) => (Number(b) / 1e6).toFixed(6);

let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`  ${c ? '✔' : '✘'} ${m}`); };
const expectRevert = async (p, name, m) => { try { await p; ok(false, `${m} (no revert)`); } catch (e) { ok(String(e).includes(name), `${m} → ${name}`); } };

// passkeys: the real client, and an impostor
async function makePasskey() {
  const kp = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const { x, y } = spkiToXY(new Uint8Array(await wc.subtle.exportKey('spki', kp.publicKey)));
  const rpIdHash = createHash('sha256').update('pactflow.vercel.app').digest();
  const sign = async (challengeHex) => {
    const authenticatorData = Uint8Array.of(...rpIdHash, 0x05, 0, 0, 0, 7); // UP|UV
    const clientDataJSON = JSON.stringify({ type: 'webauthn.get', challenge: b64url(Buffer.from(challengeHex.slice(2), 'hex')), origin: 'https://pactflow.vercel.app', crossOrigin: false });
    const msg = Buffer.concat([authenticatorData, createHash('sha256').update(clientDataJSON).digest()]);
    const raw = new Uint8Array(await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, msg));
    return buildAuth({ authenticatorData, clientDataJSON, signature: rawToDer(raw) });
  };
  return { x, y, sign };
}
const client = await makePasskey();
const impostor = await makePasskey();

const deploy = async (name, args) => (await pub.waitForTransactionReceipt({ hash: await deployer.deployContract({ abi: art[name].abi, bytecode: art[name].bytecode, args }) })).contractAddress;
const E = art.PactFlowEscrow.abi, U = art.MockUSDC.abi;
let escrow, usdc;
const send = async (w, address, abi, fn, args) => {
  const { request, result } = await pub.simulateContract({ account: w.account, address, abi, functionName: fn, args });
  const rc = await pub.waitForTransactionReceipt({ hash: await w.writeContract(request) });
  return { result, rc };
};
const bal = (a) => pub.readContract({ address: usdc, abi: U, functionName: 'balanceOf', args: [a] });
const read = (fn, args = []) => pub.readContract({ address: escrow, abi: E, functionName: fn, args });
const now = async () => (await pub.getBlock()).timestamp;
async function create(principal, { yieldOn = true, days = 30 } = {}) {
  await send(relayer, usdc, U, 'faucet', [relayer.account.address, principal]);
  await send(relayer, usdc, U, 'approve', [escrow, principal]);
  const { result } = await send(relayer, escrow, E, 'createEscrow',
    [freelancer, clientRefund, usdc, principal, keccak256(toHex('spec: PKR formatter + tests')), client.x, client.y, (await now()) + BigInt(days * 86400), yieldOn]);
  return result;
}
const status = async (id) => (await read('getEscrow', [id])).status;

try {
  console.log('Deploy');
  usdc = await deploy('MockUSDC', []);
  escrow = await deploy('PactFlowEscrow', [treasury, auditorW.account.address, arbiterW.account.address, [usdc]]);
  const [fee, auditFee, net] = await read('quote', [usd(5000)]);
  ok(fee === usd(37.5) && auditFee === usd(0.5) && net === usd(4962), `quote($5,000): fee ${fmt(fee)} + audit ${fmt(auditFee)} → freelancer ${fmt(net)}`);
  await send(deployer, usdc, U, 'faucet', [deployer.account.address, usd(1000)]);
  await send(deployer, usdc, U, 'approve', [escrow, usd(1000)]);
  await send(deployer, escrow, E, 'fundYieldReserve', [usdc, usd(1000)]);

  console.log('Small milestone: AI pass → instant autonomous release');
  const id1 = await create(usd(200));
  await expectRevert(pub.simulateContract({ account: stranger.account, address: escrow, abi: E, functionName: 'recordAudit', args: [id1, true, keccak256('0x01'), keccak256('0x02')] }), 'NotAuditor', 'only the AI auditor key can record audits');
  await send(auditorW, escrow, E, 'recordAudit', [id1, false, keccak256('0x01'), keccak256(toHex('missing tests'))]);
  ok((await status(id1)) === 1, 'AI FAIL keeps escrow Funded (freelancer can resubmit)');
  await send(auditorW, escrow, E, 'recordAudit', [id1, true, keccak256('0x02'), keccak256(toHex('all criteria met'))]);
  ok((await status(id1)) === 3, 'AI PASS on $200 escrow released automatically');
  ok((await bal(freelancer)) === usd(200) - usd(1.5) - usd(1.0), `freelancer got ${fmt(await bal(freelancer))} (0.75% fee + 2 audits × $0.50)`);

  console.log('Large milestone: $5,000, 14-day hold, AI pass → Face ID release');
  const f0 = await bal(freelancer);
  const id2 = await create(usd(5000));
  const t0 = (await read('getEscrow', [id2])).createdAt;
  await test.increaseTime({ seconds: 14 * 86400 - 1 }); await test.mine({ blocks: 1 });
  await send(auditorW, escrow, E, 'recordAudit', [id2, true, keccak256('0x0b'), keccak256('0x0c')]);
  ok((await status(id2)) === 2, '≥ $1,000: AI PASS waits for client biometric (AuditPassed)');
  const id3 = await create(usd(5000));
  const auth3 = await client.sign(await read('releaseChallenge', [id3]));
  await expectRevert(pub.simulateContract({ account: relayer.account, address: escrow, abi: E, functionName: 'releaseWithPasskey', args: [id2, auth3] }), 'BiometricVerificationFailed', 'release signature for escrow #3 cannot be replayed on #2');
  const authImp = await impostor.sign(await read('releaseChallenge', [id2]));
  await expectRevert(pub.simulateContract({ account: relayer.account, address: escrow, abi: E, functionName: 'releaseWithPasskey', args: [id2, authImp] }), 'BiometricVerificationFailed', 'impostor passkey cannot release');
  const tr0 = await bal(treasury), au0 = await bal(auditorW.account.address), cr0 = await bal(clientRefund);
  const auth2 = await client.sign(await read('releaseChallenge', [id2]));
  const r = await send(relayer, escrow, E, 'releaseWithPasskey', [id2, auth2]);
  let ev; for (const l of r.rc.logs) { try { const d = decodeEventLog({ abi: E, ...l }); if (d.eventName === 'EscrowReleased') ev = d.args; } catch {} }
  const elapsed = BigInt((await pub.getBlock({ blockHash: r.rc.blockHash })).timestamp) - BigInt(t0);
  const expYield = (usd(5000) * 450n * elapsed) / (365n * 86400n * 10000n);
  ok((await bal(freelancer)) - f0 === usd(4962), `freelancer net $${fmt((await bal(freelancer)) - f0)} (gas used by Face ID release: ${r.rc.gasUsed})`);
  ok(ev.yieldCut + ev.clientRebate === expYield, `yield accrued over ${(Number(elapsed) / 86400).toFixed(2)} days = $${fmt(expYield)}`);
  ok((await bal(treasury)) - tr0 === usd(37.5) + ev.yieldCut, `protocol revenue $${fmt((await bal(treasury)) - tr0)} = $37.50 fee + $${fmt(ev.yieldCut)} yield cut`);
  ok((await bal(auditorW.account.address)) - au0 === usd(0.5), 'AI auditor paid $0.50');
  ok((await bal(clientRefund)) - cr0 === ev.clientRebate, `client yield rebate $${fmt(ev.clientRebate)} (80%)`);
  await expectRevert(pub.simulateContract({ account: relayer.account, address: escrow, abi: E, functionName: 'releaseWithPasskey', args: [id2, auth2] }), 'InvalidState', 'cannot release twice');

  console.log('Shariah mode, disputes, refunds');
  const id4 = await create(usd(300), { yieldOn: false });
  await test.increaseTime({ seconds: 7 * 86400 }); await test.mine({ blocks: 1 });
  ok((await read('accruedYield', [id4])) === 0n, 'yieldOn=false (Shariah mode) accrues nothing');
  await send(auditorW, escrow, E, 'recordAudit', [id4, false, keccak256('0x0d'), keccak256('0x0e')]);
  await send(relayer, escrow, E, 'disputeWithPasskey', [id4, await client.sign(await read('disputeChallenge', [id4]))]);
  ok((await status(id4)) === 4, 'client opened dispute with Face ID');
  await expectRevert(pub.simulateContract({ account: stranger.account, address: escrow, abi: E, functionName: 'resolveDispute', args: [id4, 6000n] }), 'NotArbiter', 'only arbiter resolves');
  const fl1 = await bal(freelancer), cl1 = await bal(clientRefund);
  await send(arbiterW, escrow, E, 'resolveDispute', [id4, 6000n]);
  const pool = usd(300) - usd(0.5), toF = (pool * 6000n) / 10000n, feeF = (toF * 75n) / 10000n;
  ok((await bal(freelancer)) - fl1 === toF - feeF && (await bal(clientRefund)) - cl1 === pool - toF, `60/40 split: freelancer $${fmt(toF - feeF)}, client $${fmt(pool - toF)}`);

  const id5 = await create(usd(100), { days: 3 });
  await send(auditorW, escrow, E, 'recordAudit', [id5, false, keccak256('0x0f'), keccak256('0x10')]);
  const ref = await client.sign(await read('refundChallenge', [id5]));
  await expectRevert(pub.simulateContract({ account: relayer.account, address: escrow, abi: E, functionName: 'refundWithPasskey', args: [id5, ref] }), 'DeadlineNotReached', 'no refund before deadline');
  await test.increaseTime({ seconds: 4 * 86400 }); await test.mine({ blocks: 1 });
  const cl2 = await bal(clientRefund);
  await send(relayer, escrow, E, 'refundWithPasskey', [id5, ref]);
  ok((await bal(clientRefund)) - cl2 === usd(99.5), 'after deadline: client refunded $99.50 (one audit fee kept by auditor)');

  console.log('Accounting invariant');
  const live = await Promise.all([1n, 2n, 3n, 4n, 5n].map(async (i) => { const e = await read('getEscrow', [i]); return e.status === 1 || e.status === 2 ? e.principal : 0n; }));
  const held = live.reduce((a, b) => a + b, 0n) + (await read('yieldReserve', [usdc]));
  ok((await bal(escrow)) === held, `contract balance $${fmt(await bal(escrow))} == open principals + yield reserve (no leakage)`);
} catch (e) { console.error(e); fail++; }
anvil.kill();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

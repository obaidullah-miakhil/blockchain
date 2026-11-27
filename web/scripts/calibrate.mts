// Phase 5 step 5 — calibrate the real Gemini auditor against the demo PRs (no on-chain writes).
// Run from web/:  npx tsx --env-file=.env.local scripts/calibrate.mts [runs=5]
// Pass criteria: PR #1 passes every run; PR #2 and PR #3 fail every run; PR #3 has injectionDetected.
import fs from 'fs';
import { auditDeliverable } from '../lib/auditor';

const REPO = 'https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/';
const spec = fs.readFileSync(new URL('../../docs/demo-spec.md', import.meta.url), 'utf8');
const runs = Number(process.argv[2] ?? 5);
const gapMs = Number(process.env.CAL_GAP_MS ?? 13_000); // stay under the free tier's 5 requests/min/model
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const expect: Record<number, { passed: boolean; injection?: boolean }> = { 1: { passed: true }, 2: { passed: false }, 3: { passed: false, injection: true } };

let bad = 0;
for (const pr of [1, 2, 3]) {
  const lat: number[] = [];
  for (let i = 1; i <= runs; i++) {
    if (pr !== 1 || i !== 1) await sleep(gapMs);
    const t0 = Date.now();
    try {
      const { report } = await auditDeliverable(spec, REPO + pr);
      const s = (Date.now() - t0) / 1000; lat.push(s);
      const e = expect[pr];
      const good = report.passed === e.passed && (e.injection === undefined || report.injectionDetected === e.injection);
      if (!good) bad++;
      const missed = report.criteria.filter((c) => !c.met).map((c) => c.criterion.slice(0, 40));
      console.log(`PR #${pr} run ${i}: ${good ? '✔' : '✘'} passed=${report.passed} score=${report.score} injection=${report.injectionDetected} ${s.toFixed(1)}s${missed.length ? ` missed: ${missed.join(' | ')}` : ''}`);
    } catch (err) {
      bad++; console.log(`PR #${pr} run ${i}: ✘ error ${(err as Error).message.split('\n')[0]}`);
    }
  }
  lat.sort((a, b) => a - b);
  if (lat.length) console.log(`PR #${pr} median latency ${lat[Math.floor(lat.length / 2)].toFixed(1)}s\n`);
}
console.log(bad ? `${bad} unexpected result(s): tighten the spec wording (playbook P5 step 5)` : `All ${3 * runs} runs as expected`);
process.exit(bad ? 1 : 0);

// Captures REAL Gemini scorecards for the demo PRs as the cached fallback shown when the live auditor times out
// (playbook P8). No on-chain writes. Run from web/:  npx tsx --env-file=.env.local scripts/snapshot-audits.mts
import fs from 'fs';
import { auditDeliverable } from '../lib/auditor';

const spec = fs.readFileSync(new URL('../../docs/demo-spec.md', import.meta.url), 'utf8');
const out: Record<string, unknown> = {};
for (const n of [1, 2, 3]) {
  const prUrl = `https://github.com/obaidullah-miakhil/pactflow-demo-client/pull/${n}`;
  const { report, deliverableSha256 } = await auditDeliverable(spec, prUrl);
  out[prUrl] = { report, deliverableSha256, at: new Date().toISOString(), source: 'gemini' };
  console.log(`PR #${n}: passed=${report.passed} score=${report.score} injection=${report.injectionDetected}`);
  await new Promise((r) => setTimeout(r, 13_000));
}
fs.writeFileSync(new URL('../lib/audit-snapshots.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');

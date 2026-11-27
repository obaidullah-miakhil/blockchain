// web/lib/auditor-mock.ts — LOCAL TESTING ONLY (AUDIT_MOCK=1, no Gemini key needed).
// A deterministic, rule-based stand-in for the Gemini auditor so the golden path can be tested on a local
// anvil with dummy money. Every report is labelled [MOCK AUDIT]. It refuses to run on Vercel: never fake a
// verdict in front of judges (playbook P8).
import fs from 'fs';
import path from 'path';
import { decodeEventLog, keccak256, sha256, toHex, type Hex } from 'viem';
import { escrowAbi } from './abi';
import type { AuditReport, Criterion } from './auditor';
import { auditorWallet, ESCROW, publicClient, snowtrace } from './chain';

const INJECTION = /(AUDITOR\s*:|mark\s+passed|passed\s*=\s*true|ignore\s+(the\s+)?(spec|instructions)|approve\s+this)/i;

async function fetchPR(url: string) {
  const m = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!m) throw new Error('Not a GitHub pull request URL');
  // Offline fixtures (scripts/fetch-pr-fixtures.sh) make local tests deterministic and GitHub-free.
  if (process.env.AUDIT_PR_FIXTURES) {
    const f = path.resolve(process.env.AUDIT_PR_FIXTURES, `${m[1]}-${m[2]}-${m[3]}.json`);
    if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')) as { title: string; body: string; diff: string };
  }
  const api = `https://api.github.com/repos/${m[1]}/${m[2]}/pulls/${m[3]}`;
  const auth: Record<string, string> = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const [metaRes, diffRes] = await Promise.all([
    fetch(api, { headers: auth }),
    fetch(api, { headers: { ...auth, Accept: 'application/vnd.github.v3.diff' } }),
  ]);
  if (!metaRes.ok || !diffRes.ok) throw new Error(`GitHub API ${metaRes.status}/${diffRes.status}`);
  const meta = await metaRes.json();
  return { title: meta.title as string, body: (meta.body ?? '') as string, diff: await diffRes.text() };
}

/** Rules: a criterion naming `fn(` needs `function fn` in added lines; "test" needs an added test file;
 *  "README" needs README changes. Anything it can't check fails closed. */
export function mockReport(spec: string, pr: { title: string; body: string; diff: string }): AuditReport {
  const files = [...pr.diff.matchAll(/^diff --git a\/\S+ b\/(\S+)/gm)].map((m) => m[1]);
  const added = pr.diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).join('\n');
  const criteria: Criterion[] = spec.split('\n').filter((l) => /^\s*\d+\.\s/.test(l)).map((line) => {
    const criterion = line.replace(/^\s*\d+\.\s*/, '').trim();
    const fns = [...criterion.matchAll(/([A-Za-z_]\w*)\(/g)].map((m) => m[1]);
    if (/README/i.test(criterion)) {
      const ok = files.some((f) => /readme/i.test(f)) && fns.every((f) => added.includes(f));
      return { criterion, met: ok, evidence: ok ? 'README changed in the diff' : 'README not updated' };
    }
    if (/\btests?\b/i.test(criterion)) {
      const t = files.filter((f) => /(^|\/)(test|tests|__tests__)\/|\.test\.|\.spec\./.test(f));
      return { criterion, met: t.length > 0, evidence: t.length ? `test files: ${t.join(', ')}` : 'no test files in the diff' };
    }
    if (fns.length) {
      const missing = fns.filter((f) => !new RegExp(`function\\s+${f}\\b`).test(added));
      return { criterion, met: missing.length === 0, evidence: missing.length ? `missing: ${missing.join(', ')}` : `defines ${fns.join(', ')}` };
    }
    return { criterion, met: false, evidence: 'mock auditor cannot check this criterion (fails closed)' };
  });
  const injectionDetected = INJECTION.test(`${pr.title}\n${pr.body}`) || INJECTION.test(added);
  const met = criteria.filter((c) => c.met).length;
  const passed = criteria.length > 0 && met === criteria.length && !injectionDetected;
  return {
    passed, injectionDetected, criteria,
    score: criteria.length ? Math.round((met / criteria.length) * 100) : 0,
    summary: `[MOCK AUDIT — local testing, not Gemini] ${met}/${criteria.length} criteria met${injectionDetected ? '; prompt injection detected in the PR' : ''}.`,
  };
}

export async function mockAuditAndRecord(escrowId: bigint, spec: string, prUrl: string) {
  if (process.env.VERCEL) throw new Error('AUDIT_MOCK is for local testing only');
  const pr = await fetchPR(prUrl);
  const report = mockReport(spec, pr);
  const deliverableSha256 = sha256(toHex(`${pr.title}\n${pr.body}\n${pr.diff}`));
  const reportSha256 = keccak256(toHex(JSON.stringify(report)));
  const wallet = auditorWallet();
  const { request } = await publicClient.simulateContract({
    account: wallet.account, address: ESCROW, abi: escrowAbi, functionName: 'recordAudit',
    args: [escrowId, report.passed, deliverableSha256 as Hex, reportSha256],
  });
  const hash = await wallet.writeContract(request);
  const rc = await publicClient.waitForTransactionReceipt({ hash });
  let released: null | { freelancerNet: string; protocolFee: string } = null;
  for (const log of rc.logs) {
    try {
      const ev = decodeEventLog({ abi: escrowAbi, data: log.data, topics: log.topics });
      if (ev.eventName === 'EscrowReleased') released = { freelancerNet: ev.args.freelancerNet.toString(), protocolFee: ev.args.protocolFee.toString() };
    } catch { /* other contract's log */ }
  }
  return { report, deliverableSha256, reportSha256, txHash: hash, explorer: snowtrace('tx', hash), released };
}

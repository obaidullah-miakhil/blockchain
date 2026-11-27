// web/app/api/audit/route.ts — POST { escrowId, spec, prUrl } → AI scorecard + on-chain verdict
import { auditAndRecord } from '../../../lib/auditor';
import { mockAuditAndRecord } from '../../../lib/auditor-mock';

export const maxDuration = 60;

export async function POST(req: Request) {
  const { escrowId, spec, prUrl } = (await req.json()) as { escrowId: string; spec: string; prUrl: string };
  try {
    return Response.json({ ok: true, ...(await (process.env.AUDIT_MOCK === '1' ? mockAuditAndRecord : auditAndRecord)(BigInt(escrowId), spec, prUrl)) });
  } catch (e) {
    // Fail closed: nothing is written on-chain, funds stay in escrow.
    return Response.json({ ok: false, error: (e as Error).message.split('\n')[0] }, { status: 502 });
  }
}

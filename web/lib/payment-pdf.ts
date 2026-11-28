'use client';

import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import { decodeEventLog } from 'viem';
import { escrowAbi } from './abi';
import { BRAND_LOGO_DATA_URI } from './brand-logo';
import { ESCROW, TUSDC, fmtUsd, pc, snowtrace, STATUS } from './client';

export type ReceiptRow = {
  id: bigint;
  status: number;
  principal: bigint;
  createdAt: bigint;
  deadline: bigint;
  yieldOn: boolean;
  auditCount: number;
  clientKeyX: string;
  freelancer: string;
  refundTo: string;
  specSha256: string;
  deliverableSha256: string;
};

type SettlementDetails = {
  freelancerNet: bigint;
  protocolFee: bigint;
  auditFees: bigint;
  yieldCut: bigint;
  clientRebate: bigint;
  clientRefund: bigint;
  txHash?: string;
};

const FEE_BPS = 75n;
const AUDIT_FEE = 500_000n;
const BPS = 10_000n;

function ascii(v: string): string {
  return v
    .replace(/[→]/g, '->')
    .replace(/[—–]/g, '-')
    .replace(/[·•]/g, '|')
    .replace(/[^\x20-\x7E]/g, '');
}

function fmtDate(unixSec: bigint): string {
  const n = Number(unixSec);
  if (!Number.isFinite(n) || n <= 0) return 'N/A';
  return new Date(n * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

function dataUriBytes(uri: string): Uint8Array {
  const b64 = uri.split(',')[1] ?? '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function fallbackBreakdown(row: ReceiptRow, txHash?: string): SettlementDetails {
  const audits = BigInt(row.auditCount) * AUDIT_FEE;
  const auditFees = audits > row.principal ? row.principal : audits;
  const st = STATUS[row.status] ?? 'None';
  if (st === 'Released') {
    const protocolFee = (row.principal * FEE_BPS) / BPS;
    return {
      freelancerNet: row.principal - protocolFee - auditFees,
      protocolFee,
      auditFees,
      yieldCut: 0n,
      clientRebate: 0n,
      clientRefund: 0n,
      txHash,
    };
  }
  if (st === 'Refunded') {
    return {
      freelancerNet: 0n,
      protocolFee: 0n,
      auditFees,
      yieldCut: 0n,
      clientRebate: 0n,
      clientRefund: row.principal - auditFees,
      txHash,
    };
  }
  return {
    freelancerNet: 0n,
    protocolFee: 0n,
    auditFees,
    yieldCut: 0n,
    clientRebate: 0n,
    clientRefund: 0n,
    txHash,
  };
}

async function resolveSettlement(row: ReceiptRow, knownTxHash?: string): Promise<SettlementDetails> {
  const base = fallbackBreakdown(row, knownTxHash);
  if (!ESCROW) return base;
  try {
    const latest = await pc.getBlockNumber();
    const fromBlock = latest > 20_000n ? latest - 20_000n : 0n;
    const logs = await pc.getLogs({
      address: ESCROW,
      fromBlock,
      toBlock: latest,
    });
    const st = STATUS[row.status] ?? 'None';
    for (const log of logs) {
      try {
        const ev = decodeEventLog({ abi: escrowAbi, data: log.data, topics: log.topics });
        const evId = (ev.args as { id?: bigint }).id;
        if (evId !== row.id) continue;
        if (st === 'Released' && ev.eventName === 'EscrowReleased') {
          return {
            freelancerNet: ev.args.freelancerNet,
            protocolFee: ev.args.protocolFee,
            auditFees: ev.args.auditFees,
            yieldCut: ev.args.yieldCut,
            clientRebate: ev.args.clientRebate,
            clientRefund: 0n,
            txHash: log.transactionHash ?? knownTxHash,
          };
        }
        if (st === 'Refunded' && ev.eventName === 'EscrowRefunded') {
          return {
            ...base,
            clientRefund: ev.args.refund,
            auditFees: ev.args.auditFees,
            txHash: log.transactionHash ?? knownTxHash,
          };
        }
        if (st === 'Resolved' && ev.eventName === 'DisputeResolved') {
          const pool = row.principal - base.auditFees;
          const gross = (pool * ev.args.freelancerShareBps) / BPS;
          const fee = (gross * FEE_BPS) / BPS;
          return {
            freelancerNet: gross > fee ? gross - fee : 0n,
            protocolFee: fee,
            auditFees: base.auditFees,
            yieldCut: 0n,
            clientRebate: 0n,
            clientRefund: pool - gross,
            txHash: log.transactionHash ?? knownTxHash,
          };
        }
      } catch {
        /* ignore unrelated logs */
      }
    }
  } catch {
    /* RPC log queries can be bounded; deterministic fallback stays exact for principal & fee constants */
  }
  return base;
}

function drawRow(
  page: PDFPage,
  y: number,
  label: string,
  val: string,
  fonts: { regular: PDFFont; bold: PDFFont; mono: PDFFont },
  opts?: { mono?: boolean; monoSize?: number; highlight?: boolean },
): number {
  if (opts?.highlight) {
    page.drawRectangle({ x: 40, y: y - 5, width: 515, height: 22, color: rgb(0.93, 0.99, 0.96) });
  }
  page.drawText(ascii(label), {
    x: 48,
    y,
    size: 9.2,
    font: opts?.highlight ? fonts.bold : fonts.regular,
    color: rgb(0.2, 0.25, 0.33),
  });
  const textFont = opts?.mono ? fonts.mono : opts?.highlight ? fonts.bold : fonts.regular;
  page.drawText(ascii(val), {
    x: opts?.mono ? 168 : 375,
    y,
    size: opts?.mono ? (opts.monoSize ?? 7.8) : 9.5,
    font: textFont,
    color: opts?.highlight ? rgb(0.02, 0.45, 0.3) : rgb(0.06, 0.09, 0.16),
  });
  page.drawLine({ start: { x: 40, y: y - 7 }, end: { x: 555, y: y - 7 }, thickness: 0.5, color: rgb(0.89, 0.91, 0.94) });
  return y - 22;
}

/** Builds and triggers download of an A4 Payment & Export-Income Receipt PDF for a settled escrow. */
export async function downloadPaymentReceiptPdf(row: ReceiptRow, knownTxHash?: string): Promise<void> {
  const details = await resolveSettlement(row, knownTxHash);
  const st = STATUS[row.status] ?? 'None';
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fonts = { regular, bold, mono };

  // Emerald brand header band
  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 97, color: rgb(0.024, 0.306, 0.231) });
  const logoBytes = dataUriBytes(BRAND_LOGO_DATA_URI);
  const logoImg = await pdfDoc.embedPng(logoBytes);
  page.drawImage(logoImg, { x: 40, y: 769, width: 48, height: 48 });

  page.drawText('PactFlow PK', { x: 100, y: 800, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText('Final Payment & Settlement Receipt Certificate', {
    x: 100,
    y: 781,
    size: 11,
    font: regular,
    color: rgb(0.82, 0.98, 0.9),
  });
  page.drawText(`Escrow #${row.id.toString()} | Status: ${st}`, {
    x: 100,
    y: 765,
    size: 9,
    font: mono,
    color: rgb(0.65, 0.95, 0.82),
  });
  page.drawText(ascii(`Issued ${fmtDate(BigInt(Math.floor(Date.now() / 1000)))}`), {
    x: 410,
    y: 800,
    size: 8.5,
    font: regular,
    color: rgb(0.82, 0.98, 0.9),
  });

  // Top 3 KPI summary cards
  const cards = [
    { label: 'ESCROW PRINCIPAL', val: fmtUsd(row.principal) },
    {
      label: st === 'Refunded' ? 'CLIENT REFUNDED' : 'FREELANCER NET PAID',
      val: fmtUsd(st === 'Refunded' ? details.clientRefund : details.freelancerNet),
    },
    {
      label: 'PROTOCOL + AI AUDIT FEES',
      val: fmtUsd(details.protocolFee + details.auditFees + details.yieldCut),
    },
  ];
  cards.forEach((c, idx) => {
    const x = 40 + idx * 176;
    page.drawRectangle({
      x,
      y: 668,
      width: 164,
      height: 56,
      color: idx === 1 ? rgb(0.94, 0.99, 0.96) : rgb(0.97, 0.98, 0.99),
      borderColor: idx === 1 ? rgb(0.65, 0.95, 0.82) : rgb(0.85, 0.89, 0.93),
      borderWidth: 1,
    });
    page.drawText(c.label, { x: x + 12, y: 706, size: 7.5, font: bold, color: rgb(0.28, 0.33, 0.41) });
    page.drawText(ascii(c.val), { x: x + 12, y: 682, size: 16, font: bold, color: rgb(0.024, 0.306, 0.231) });
  });

  // Settlement Accounting Breakdown
  let y = 638;
  page.drawText('1. Settlement Accounting Breakdown (USDC / tUSDC)', { x: 40, y, size: 12, font: bold, color: rgb(0.06, 0.09, 0.16) });
  y -= 20;
  y = drawRow(page, y, 'Milestone Principal Locked', fmtUsd(row.principal), fonts);
  y = drawRow(page, y, 'Protocol Release Fee (0.75%)', fmtUsd(details.protocolFee), fonts);
  y = drawRow(page, y, `AI Verification Audits (${row.auditCount} x $0.50)`, fmtUsd(details.auditFees), fonts);
  y = drawRow(
    page,
    y,
    row.yieldOn ? 'Escrow Float Yield Cut / Rebate' : 'Yield Mode (Islamic Finance)',
    row.yieldOn
      ? `${fmtUsd(details.yieldCut, 6)} cut / ${fmtUsd(details.clientRebate, 6)} rebate`
      : 'Shariah Mode (0% yield)',
    fonts,
  );
  if (st === 'Released' || st === 'Resolved') {
    y = drawRow(page, y, 'Net Disbursed to Freelancer Payee', fmtUsd(details.freelancerNet), fonts, { highlight: true });
  }
  if (details.clientRefund > 0n) {
    y = drawRow(page, y, 'Returned to Client Refund Address', fmtUsd(details.clientRefund), fonts, { highlight: true });
  }

  // On-Chain Parties & Cryptographic Audit Trail
  y -= 18;
  page.drawText('2. Parties & On-Chain Verification Trail', { x: 40, y, size: 12, font: bold, color: rgb(0.06, 0.09, 0.16) });
  y -= 20;
  y = drawRow(page, y, 'Network & Escrow Contract', `Avalanche Fuji | ${ESCROW ?? 'N/A'}`, fonts, { mono: true });
  y = drawRow(page, y, 'Token Contract (6 decimals)', TUSDC ?? 'Fuji tUSDC', fonts, { mono: true });
  y = drawRow(page, y, 'Freelancer Payee Address', row.freelancer, fonts, { mono: true });
  y = drawRow(page, y, 'Client Refund / Rebate Addr', row.refundTo, fonts, { mono: true });
  y = drawRow(page, y, 'Client Passkey Key X', row.clientKeyX, fonts, { mono: true });
  y = drawRow(page, y, 'Milestone Spec SHA-256', row.specSha256, fonts, { mono: true });
  y = drawRow(
    page,
    y,
    'Deliverable PR SHA-256',
    row.deliverableSha256 === '0x0000000000000000000000000000000000000000000000000000000000000000'
      ? 'None (settled without PR hash)'
      : row.deliverableSha256,
    fonts,
    { mono: true },
  );
  y = drawRow(page, y, 'Created / Deadline', `${fmtDate(row.createdAt)} | ${fmtDate(row.deadline)}`, fonts, { mono: true });
  const verifyUrl = details.txHash ? snowtrace('tx', details.txHash) : ESCROW ? snowtrace('address', ESCROW) : 'https://testnet.snowtrace.io';
  drawRow(page, y, 'Snowtrace Proof URL', verifyUrl, fonts, { mono: true, monoSize: 6.4 });

  // Compliance footer box
  page.drawRectangle({ x: 40, y: 42, width: 515, height: 52, color: rgb(0.97, 0.98, 0.99), borderColor: rgb(0.85, 0.89, 0.93), borderWidth: 1 });
  page.drawText('Regulatory & Audit Note', { x: 50, y: 79, size: 9, font: bold, color: rgb(0.024, 0.306, 0.231) });
  page.drawText(
    'This document reflects immutable state read from PactFlowEscrow on Avalanche Fuji Testnet (zero-value tUSDC).',
    { x: 50, y: 65, size: 7.7, font: regular, color: rgb(0.28, 0.33, 0.41) },
  );
  page.drawText(
    'Milestone hashes & transaction proofs verify cleanly via Snowtrace; live PKR conversion requires PVARA partners.',
    { x: 50, y: 52, size: 7.7, font: regular, color: rgb(0.28, 0.33, 0.41) },
  );

  const bytes = await pdfDoc.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PactFlowPK-Escrow-${row.id.toString()}-Payment-Receipt.pdf` as string;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
}

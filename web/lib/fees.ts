// web/lib/fees.ts — the savings calculator shown on stage. Every assumption is visible and editable.
export type Rail = { name: string; cost: number; net: number; notes: string };

export type Assumptions = {
  upworkFreelancerPct: number; // Upwork variable fee 0–15%, ~10% typical
  payoneerFxPct: number;       // Payoneer withdrawal FX markup (≈1.2–4%)
  offRampPct: number;          // USDC → PKR via a PVARA-licensed exchange / P2P spread (be honest!)
};

export const DEFAULTS: Assumptions = { upworkFreelancerPct: 10, payoneerFxPct: 2.5, offRampPct: 1.0 };

export function compareRails(amount: number, a: Assumptions = DEFAULTS): Rail[] {
  const fiverr = amount * 0.2 + amount * 0.055 + 3;
  const upwork = amount * (a.upworkFreelancerPct / 100) + amount * 0.05 + 2.99;
  const payCard = amount * 0.0399 + 0.49;
  const payCardTotal = payCard + (amount - payCard) * 0.04;
  const payAch = amount * 0.01;
  const payAchTotal = payAch + (amount - payAch) * (a.payoneerFxPct / 100);
  const pf = amount * 0.0075 + 0.5;
  const pfWithOffRamp = pf + (amount - pf) * (a.offRampPct / 100);
  // net = amount minus TOTAL drag on both sides of the deal (buyer + seller fees)
  const row = (name: string, cost: number, notes: string): Rail => ({ name, cost: round(cost), net: round(amount - cost), notes });
  return [
    row('Fiverr + Payoneer', fiverr, '20% seller + 5.5% buyer + $3 withdrawal (marketplace incl. client discovery)'),
    row('Upwork', upwork, `${a.upworkFreelancerPct}% freelancer + 5% client + $2.99 non-US ACH`),
    row('Payoneer card + FX', payCardTotal, '3.99% + $0.49 card, 4% FX on withdrawal'),
    row('Payoneer ACH + FX', payAchTotal, `1% ACH + ${a.payoneerFxPct}% FX on withdrawal`),
    row('PactFlow PK (USDC on-chain)', pf, '0.75% release fee + $0.50 AI audit'),
    row('PactFlow PK + PKR off-ramp', pfWithOffRamp, `adds ${a.offRampPct}% USDC→PKR conversion (the honest comparison)`),
  ];
}

/** Protocol revenue for one escrow: fee + audit fee + 20% of float yield at 4.5% APR. */
export function unitEconomics(amount: number, holdDays = 14, audits = 1, yieldOn = true) {
  const fee = amount * 0.0075;
  const auditFees = audits * 0.5;
  const yieldTotal = yieldOn ? (amount * 0.045 * holdDays) / 365 : 0;
  const yieldCut = yieldTotal * 0.2;
  const geminiCost = audits * 0.01;  // conservative per-audit LLM + GitHub API budget
  const gasCost = 0.02;              // create + audit + release on C-Chain, generous
  const revenue = fee + auditFees + yieldCut;
  return { fee, auditFees, yieldCut, clientRebate: yieldTotal - yieldCut, revenue: round(revenue),
    directCost: geminiCost + gasCost, grossMarginPct: round(((revenue - geminiCost - gasCost) / revenue) * 100) };
}

const round = (n: number) => Math.round(n * 100) / 100;

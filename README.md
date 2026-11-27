# PactFlow PK — AI-verified milestone escrow for Pakistan's freelancers & IT exporters (Avalanche Fuji)

**Live:** TBD · **Video:** TBD · **Contracts (verified):** PactFlowEscrow TBD · tUSDC TBD

Built at Avalanche Team1 × GDGoC GIKI BASECAMP 2026 (Nov 27–28, 2026, PKT). Full build plan: [docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf](docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf).

## Try it in 90 seconds (no wallet, no AVAX): create escrow → audit PR #1 → release with Face ID → try PR #3

TBD — judge mode is not live yet.

## Unit economics: $39.73 per $5k escrow (0.75% + $0.50 audit + 20% float yield), 99.92% gross margin

## Savings vs Payoneer / Upwork / Fiverr (all assumptions in web/lib/fees.ts)

## Security model · 21/21 end-to-end tests · Compliance (testnet; mainnet via PVARA-licensed partners)

```bash
cd contracts/test-e2e && npm i && npm test   # → 21 passed, 0 failed (needs anvil on PATH or ANVIL_BIN)
cd contracts && forge install OpenZeppelin/openzeppelin-contracts@v5.6.1 --no-git && forge build
```

Verified locally on Nov 27, 2026: 21 passed, 0 failed (Foundry 1.5.1 anvil); `forge build` clean with solc 0.8.24 — PactFlowEscrow 12,455 B, MockUSDC 5,023 B runtime bytecode.
Local anvil has no P-256 precompile, so the Face ID release used ~391k gas there (OpenZeppelin's Solidity fallback); on Fuji, ACP-204 should bring it to ~150k — to be measured in Phase 4.

## Proof txs: escrow funded · AI audit pass · Face ID release (3-way split) · injection caught · pre-seeded yield

TBD — not deployed to Fuji yet.

## Run it locally (dummy money, no AVAX or API keys)

```bash
bash scripts/local-chain.sh            # anvil + contracts + yield reserve + pre-seeded escrow
cd web && npm i && npm run dev         # http://localhost:3000 (labelled mock auditor, local only)
node web/scripts/golden-path.mjs       # browser E2E of the golden path → 15 passed, 0 failed
```

Status and runbook: [docs/HANDOVER.md](docs/HANDOVER.md).

## Built with Gemini + Google Antigravity · ACP-204 secp256r1 · OpenZeppelin WebAuthn

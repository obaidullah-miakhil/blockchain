# PactFlow PK — AI-verified milestone escrow for Pakistan's freelancers & IT exporters (Avalanche Fuji)

**Live:** https://pactflow-pk.vercel.app · **Video:** TBD · **Contracts (verified on Fuji):** PactFlowEscrow [`0x7CE97e01159C024b1671603513C33497C900A2Ff`](https://testnet.snowtrace.io/address/0x7CE97e01159C024b1671603513C33497C900A2Ff) · tUSDC [`0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55`](https://testnet.snowtrace.io/address/0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55)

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

- Yield reserve funded ($1,000 tUSDC): [testnet.snowtrace.io/tx/0x6594e8…](https://testnet.snowtrace.io/tx/0x6594e8da854624a0302069d7dd1d713b17e70657fd33f11867ccfb0bc1f4a9de)
- Pre-seeded $5,000 yield-showcase escrow #1: [tx](https://testnet.snowtrace.io/tx/0x2a7210c6233148aaf8856f41061c75926f2f2506318d5ec864fbee8cee2fc141)
- Smoke test: $200 escrow #2 funded ([tx](https://testnet.snowtrace.io/tx/0x4b082016b6226d599ad491d3443a208aff5493dd7b664fdf107f55cf22c42225)) → AI pass auto-release with the 3-way split $198.00 freelancer / $1.50 treasury / $0.50 auditor ([tx](https://testnet.snowtrace.io/tx/0xe6723f5f0fce0c7d0bbaa03b1f89d53af157527d6a1844d6d0659c7bf4f1b63a))
- Still to record: a Face ID release via the relayer, and the injection-caught audit (PR #3) on the live app.

## Run it locally (dummy money, no AVAX or API keys)

```bash
bash scripts/local-chain.sh            # anvil + contracts + yield reserve + pre-seeded escrow
cd web && npm i && npm run dev         # http://localhost:3000 (labelled mock auditor, local only)
node web/scripts/golden-path.mjs       # browser E2E of the golden path → 15 passed, 0 failed
```

Status and runbook: [docs/HANDOVER.md](docs/HANDOVER.md).

## Built with Gemini + Google Antigravity · ACP-204 secp256r1 · OpenZeppelin WebAuthn

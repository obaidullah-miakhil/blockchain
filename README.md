# PactFlow PK — AI-verified milestone escrow for Pakistan's freelancers & IT exporters (Avalanche Fuji)

**Live:** https://pactflow-pk.vercel.app · **App:** [`/app`](https://pactflow-pk.vercel.app/app) · **Project Manual:** [PDF](https://pactflow-pk.vercel.app/PactFlowPK_Project_Manual.pdf) · **Video:** TBD · **Contracts (verified on Fuji):** PactFlowEscrow [`0x7CE97e01159C024b1671603513C33497C900A2Ff`](https://testnet.snowtrace.io/address/0x7CE97e01159C024b1671603513C33497C900A2Ff) · tUSDC [`0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55`](https://testnet.snowtrace.io/address/0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55)

Built at Avalanche Team1 × GDGoC GIKI BASECAMP 2026 (Nov 27–28, 2026, PKT). Submission dossier: [docs/PactFlowPK_Final_Submission.pdf](docs/PactFlowPK_Final_Submission.pdf).

## Try it in 90 seconds (no wallet, no AVAX): create escrow → audit PR #1 → release with Face ID → try PR #3

Open https://pactflow-pk.vercel.app (or `/app`) to enrol a passkey, fund a milestone, and test the three demo PR buttons in the Freelancer view. Links: `/api/health` · pre-warm panel `/?ops=1` · [Project Manual PDF](docs/PactFlowPK_Project_Manual.pdf) · [Compliance](https://pactflow-pk.vercel.app/compliance) · [Pitch kit](docs/pitch.md)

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
- Live golden path (Nov 27, automated browser run on the production URL, virtual passkey): **15/15**
  - $5,000 escrow #3 funded ([tx](https://testnet.snowtrace.io/tx/0x56525a72ed5d299595e1499cd2ba09ebe7dadfdaca7d1c165c39ba62e96d1ca1)) → Gemini PASS on PR #1 recorded on-chain ([tx](https://testnet.snowtrace.io/tx/0xaad0fecf0050189fad3c62d2a8dbd365493ee7ab01290e89c9c0f0c9e4eb6691))
  - **Face ID release via the gas-sponsor relayer** — $4,962 freelancer / $37.50 + yield cut treasury / $0.50 auditor, **153,386 gas** with ACP-204 P-256 verification ([tx](https://testnet.snowtrace.io/tx/0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8))
  - $200 escrow #4: **PR #3 prompt injection caught → FAIL**, funds stay ([tx](https://testnet.snowtrace.io/tx/0x298d1e7a7cb44c3e2fbe21d165606e1ad898422cb226673c0fed6b737f3f0059)) · PR #2 FAIL ([tx](https://testnet.snowtrace.io/tx/0xaed7f9ab902a45c3f39a63d270492faba52bc8b37b31e478da97bf84f1a25353)) · PR #1 PASS → automatic release ([tx](https://testnet.snowtrace.io/tx/0xc784c30c9c365a19d1e8063dbbbbd85edae189e662e40936f2a66d6c2dc7c306))
- **Real device:** Touch ID on a MacBook (Chrome, macOS) — passkey enrolled on the production domain, $200 escrow #5 funded in 11.3 s, then client early release with Touch ID via the relayer, confirmed in 5.0 s, 126,877 gas, client paid no gas ([tx](https://testnet.snowtrace.io/tx/0xcdf453f4aab9d24f96c455c6c9af3fcc2653dd3c0c3c310c0176c340bbaff64b))

- Live dispute, Shariah mode and refund (Nov 27, `web/scripts/dispute-refund.mjs` on the production URL): **13/13**
  - $300 escrow #7 in **Shariah mode** (no yield accrues) ([tx](https://testnet.snowtrace.io/tx/0x62b260e7b70be35513db090aded0c2008db3e82e69562e1cedb036ae93db00ce)) → client **disputes with Face ID** ([tx](https://testnet.snowtrace.io/tx/0x7530b1ebf561397523bea998031cb11ddcb1c252eb78bfa433eeb4b882b5faac)) → **arbiter splits 60/40**: $178.65 freelancer / $120.00 client / $1.35 fee only on the freelancer's share ([tx](https://testnet.snowtrace.io/tx/0xa6338a5ac4116229f320fbe8b1ed53b3ea3617b4f5182f6385d7ab775a690fd4))
  - $100 escrow #8: AI FAIL on PR #2 ([tx](https://testnet.snowtrace.io/tx/0x3ae37517d61f1ffdecf0e6fef6ee8e83ce029fdeb0fe1f1e8eaa612ee5be7c84)) → no refund before the deadline → after it, **client refund with Face ID**: $99.50 back, $0.50 kept by the auditor ([tx](https://testnet.snowtrace.io/tx/0x90c4f9bf33b9e085c37f5524fd6ba63b48a6308b54ea963a9dbc317ec73d4c4e))

### Device compatibility (passkeys on https://pactflow-pk.vercel.app)

| Device | Browser | Enrol | Sign / release | Notes |
|---|---|---|---|---|
| MacBook (Touch ID) | Chrome | ✅ | ✅ | Nov 27, escrow #5 |
| Phone (model to be recorded) | mobile browser | ✅ | ✅ | Nov 27, owner-tested on the production URL |
| Chromium virtual authenticator | Chromium (automated) | ✅ | ✅ | golden-path 15/15 |
| iPhone (Face ID) | Safari | ⏳ | ⏳ | not tested yet |
| Android | Chrome | ⏳ | ⏳ | not tested yet |
| Windows Hello | Edge/Chrome | ⏳ | ⏳ | not tested yet |

## Run it locally (dummy money, no AVAX or API keys)

```bash
bash scripts/local-chain.sh            # anvil + contracts + yield reserve + pre-seeded escrow
cd web && npm i && npm run dev         # http://localhost:3000 (labelled mock auditor, local only)
node web/scripts/golden-path.mjs       # browser E2E of the golden path → 15 passed, 0 failed
```

Documentation: [Submission Dossier (PDF)](docs/PactFlowPK_Final_Submission.pdf) · [Project Manual (PDF)](docs/PactFlowPK_Project_Manual.pdf) · [Final Payment Dossier (PDF)](docs/PactFlowPK_Payment_Receipt.pdf) · [Brand Logo](docs/logo.png) · [Pitch Kit](docs/pitch.md).

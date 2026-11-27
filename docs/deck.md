---
title: PactFlow PK — BASECAMP 2026 Pitch Deck
---

# 1. The Fee and Trust Tax on Pakistani Builders

- **~$4.6B** FY26 IT exports and **~$1.76B** freelance receipts (**+78% YoY**) *(Source: strategy report → cite SBP)*
- On a **$5,000** foreign invoice:
  - **Upwork:** **$752.99** total fee drag *(Source: `web/lib/fees.ts` & Upwork fee schedule)*
  - **Payoneer ACH + FX:** **$173.75** total fee drag *(Source: `web/lib/fees.ts` & report fee schedules)*
  - **PactFlow PK (incl. 1% USDC→PKR off-ramp):** **$87.62** (**−50%** vs Payoneer ACH) *(Source: `web/lib/fees.ts`)*
- **The trust gap:** new foreign clients won’t prepay; freelancers won’t ship unpaid.

**Speaker notes:**
Lead with the real pain: Pakistani agencies and freelancers lose $173.75 via Payoneer ACH or $752.99 via Upwork on a $5,000 invoice—and with a new foreign client, nobody wants to go first. Even after including an honest 1% USDC-to-PKR off-ramp, PactFlow PK cuts all-in cost in half to $87.62.

---

# 2. PactFlow PK — Escrow That Pays the Moment AI Verifies Code

- **One-liner:** Escrow that pays the moment AI verifies your code — clients fund with Face ID, Gemini checks the PR against the spec, and Avalanche releases funds with no wallet and no gas.
- **Enforced on-chain state machine:**
  - `Funded` → AI pass (`< $1,000` auto-releases; `≥ $1,000` → `AuditPassed`, requires client Face ID) → `Released`
  - AI fail keeps escrow `Funded` so the freelancer can fix and resubmit (up to 5 audits)
  - Client `Disputed` → arbiter split only (`Resolved`); past deadline without passing → `Refunded`
- **No wallet, no seed phrase, no gas:** device P-256 passkey (`secp256r1`) sponsored by our relayer.

**Speaker notes:**
Explain the product in one breath: the client puts in a milestone spec and funds with Face ID. The freelancer pastes their GitHub PR. Gemini checks every criterion against the spec. Small milestones pay automatically; anything $1,000 or more still requires the client's Face ID tap to release. Funds can never be stuck or stolen by the AI.

---

# 3. It Works On-Chain Today (Technical Execution)

- **Verified Fuji contracts:** `PactFlowEscrow` (`0x7CE97e01159C024b1671603513C33497C900A2Ff`) & `tUSDC` (`0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55`) *(Source: Snowtrace Fuji)*
- **Three-way split on Snowtrace (Escrow #3, $5,000 Face ID release):** **$4,962** freelancer / **$37.50 + yield cut** treasury / **$0.50** auditor in **153,386 gas** (`ACP-204`) *(Source: [Snowtrace tx `0xe6ac6f17…`](https://testnet.snowtrace.io/tx/0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8))*
- **Real-device & AI proofs:**
  - Real MacBook Touch ID release confirmed in **5.0 s** (escrow #5) *(Source: [Snowtrace tx `0xcdf453f4…`](https://testnet.snowtrace.io/tx/0xcdf453f4aab9d24f96c455c6c9af3fcc2653dd3c0c3c310c0176c340bbaff64b))*
  - Gemini median **1.8 s**, **15/15** calibration runs correct; prompt injection caught **5/5** *(Source: `web/scripts/calibrate.mts` & [Snowtrace tx `0x298d1e7a…`](https://testnet.snowtrace.io/tx/0x298d1e7a7cb44c3e2fbe21d165606e1ad898422cb226673c0fed6b737f3f0059))*
  - Automated suites: **21/21** contract tests (no-leakage invariant) · **15/15** live golden path *(Source: `contracts/test-e2e`, `web/scripts/golden-path.mjs`)*

**Speaker notes:**
Show the Snowtrace screenshot of tx `0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8` (and smoke tx `0xe6723f5f...` for $198 / $1.50 / $0.50). Emphasize that 40% of the rubric is technical execution—every claim here is a live transaction on Avalanche Fuji verified on Snowtrace, tested end to end with real Touch ID (5.0 s) and P-256 precompile verification (153,386 gas).

---

# 4. Unit Economics and Why Avalanche

- **Three revenue streams per $5,000 escrow:** **$39.73** at **99.92%** gross margin *(Source: `web/lib/fees.ts`; verified in `contracts/test-e2e` tests #9–#12)*
  - **0.75%** release fee (**$37.50**) + **$0.50** per AI audit + **20%** of **14-day** float yield (Shariah toggle disables yield)
- **Why Avalanche C-Chain:**
  - **ACP-204 (`P256VERIFY`):** verifies Face ID / Touch ID `secp256r1` signatures directly on-chain (**153,386 gas** measured) — no wallet or auth server *(Source: [Snowtrace tx `0xe6ac6f17…`](https://testnet.snowtrace.io/tx/0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8))*
  - Low C-Chain fees make **$0.50** per-audit micro-fees viable
  - Fast finality (**5.0 s** end-to-end tap to confirmed release) *(Source: [Snowtrace tx `0xcdf453f4…`](https://testnet.snowtrace.io/tx/0xcdf453f4aab9d24f96c455c6c9af3fcc2653dd3c0c3c310c0176c340bbaff64b))*
  - Native Circle USDC support on Fuji (alongside demo `tUSDC`)

**Speaker notes:**
Point to the live revenue counters in the top bar of the app. Every $5,000 release earns $39.73 at 99.92% margin—and even in Shariah mode without yield, the protocol still makes $38.00. Avalanche makes this practical because ACP-204 verifies phone biometrics on-chain at 153k gas and settles in seconds.

---

# 5. Live Proof and Compliant Path to Market

- **Try it now:** scan the QR code in the footer (`https://pactflow-pk.vercel.app`) — judge mode runs in 90 seconds with zero wallet or AVAX
- **Compliance-first rollout (`/compliance`):**
  - **Today:** Avalanche Fuji testnet only, zero real funds
  - **Mainnet path:** only via PVARA regulatory authorisation / sandbox or a PVARA-licensed exchange partner; licensed providers handle all USDC→PKR conversion
  - **Export documentation:** immutable spec hash, PR SHA-256, scorecard hash, and tx hashes per milestone
- **Roadmap:** direct agency milestones → third-party audit API → licensed PKR off-ramp revenue share

**Speaker notes:**
Invite judges to scan the QR code in the footer to test judge mode on their own phones. Address regulation proactively: testnet only today; mainnet will launch strictly through PVARA-authorised partners, while giving freelancers an auditable on-chain trail for export-income documentation.

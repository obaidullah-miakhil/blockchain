# PactFlow PK — pitch kit (playbook Phase 10)

Everything here is either **measured by us** (marked ✅ with its source) or **from the strategy report** (marked 📄 — check the primary source before it goes on a slide). Don't add numbers that aren't in one of those two groups.

Judging (Team1 hub): **Technical execution 40%** · Innovation 20% · Ecosystem impact 20% · Real-world problem 20%. So the live, verified on-chain demo leads; revenue and the problem frame it.

## One-liner

> Escrow that pays the moment AI verifies your code. Clients fund with Face ID, Gemini checks the pull request against the agreed spec, and Avalanche releases the money — no wallet, no gas.

## Numbers you can say on stage

| Claim | Value | Source |
|---|---|---|
| Fee drag on a $5,000 invoice via Payoneer ACH + FX | $173.75 | ✅ `web/lib/fees.ts` (assumptions editable on screen); 📄 fee schedules from the report |
| Via Upwork | $752.99 | ✅ `fees.ts`; 📄 Upwork fee schedule |
| PactFlow all-in incl. 1% USDC→PKR off-ramp | $87.62 (−50% vs Payoneer ACH) | ✅ `fees.ts` |
| Protocol revenue per $5,000 escrow | $39.73 at 99.92% gross margin (0.75% fee + $0.50 audit + 20% of 14-day float yield) | ✅ `fees.ts`; contract split verified in e2e tests #9–#12 |
| Face ID release, on-chain signature check | 153,386 gas on Fuji (ACP-204 P-256 precompile) | ✅ [tx](https://testnet.snowtrace.io/tx/0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8) |
| Real Touch ID release, tap to confirmed | 5.0 s (MacBook, Chrome) | ✅ escrow #5, [tx](https://testnet.snowtrace.io/tx/0xcdf453f4aab9d24f96c455c6c9af3fcc2653dd3c0c3c310c0176c340bbaff64b) |
| AI audit (model time) | median 1.8 s; 15/15 calibration runs correct | ✅ `web/scripts/calibrate.mts`, Nov 27 |
| Prompt injection | caught 5/5 (model + code-level guard); funds never move on a fail | ✅ calibration + live [tx](https://testnet.snowtrace.io/tx/0x298d1e7a7cb44c3e2fbe21d165606e1ad898422cb226673c0fed6b737f3f0059) |
| Tests | 21/21 contract scenarios incl. no-leakage invariant; 15/15 live golden path | ✅ `contracts/test-e2e`, `web/scripts/golden-path.mjs` |
| Pakistan IT exports / freelance receipts | ~$4.6B FY26 / ~$1.76B (+78% YoY) | 📄 report → cite SBP |

Do **not** claim: mainnet, real USDC volume, x402, ERC-4337, CCTP, customers, or "built with Antigravity" (unless the team actually builds part of it there before submission).

## Five slides

1. **The fee and trust tax on Pakistani builders.** 📄 $4.6B IT exports, $1.76B freelance receipts. A $5,000 invoice loses $173.75 via Payoneer, $752.99 via Upwork — and new foreign clients won't prepay.
2. **PactFlow PK.** One-liner + the state machine (Funded → AuditPassed → Released; dispute → arbiter split; refund after deadline). Face ID for clients; no wallet, no gas.
3. **It works, on-chain, today (technical execution).** Verified contracts on Fuji · live golden path 15/15 · real Touch ID release in 5.0 s · Face ID check costs 153k gas via ACP-204 · injection caught · 21/21 contract tests with a no-leakage invariant. Snowtrace screenshot of the three-way split.
4. **Unit economics and why Avalanche.** $39.73 per $5,000 escrow at 99.92% margin (three streams); live revenue counters. Avalanche: ACP-204 makes passkeys verifiable on-chain (no wallet, no auth server); cheap enough for $0.50 audits; fast finality; Circle USDC on Fuji.
5. **Live proof + path to market.** QR code to the app (footer) and the verified contract. Mainnet only via PVARA's process or a licensed partner (see /compliance). Roadmap: agency plans → audit API for other platforms → licensed PKR off-ramp partner.

## Three-minute stage script (four acts)

Before going on: open `https://pactflow-pk.vercel.app/?ops=1` — everything **ALL GREEN**. Have Snowtrace tabs open for the contract and the last release.

| Time | Say | Do |
|---|---|---|
| 0:00–0:35 | "A Peshawar agency finishes a $5,000 milestone. Payoneer takes $173. Upwork takes $753. And a new client won't pay up front at all." | Point at the savings panel; drag the slider. "PactFlow, including converting to rupees: $87.62." |
| 0:35–1:05 | "The client funds it with Face ID. No wallet, no seed phrase, no gas — the key lives in their phone." | Client tab → Fund **$5,000** (passkey already enrolled). Show "funded in N s · Snowtrace". |
| 1:05–1:55 | "Now the freelancer submits the work. Gemini checks the actual code against each acceptance criterion, and the verdict and the code's fingerprint go on-chain." | Freelancer tab → **PR #1** chip → Submit → PASS scorecard. "Over $1,000, so the client confirms." Ledger → **Release payment with Face ID** → Touch ID → "release confirmed in ~5 s". Snowtrace: $4,962 / $37.50 / $0.50. |
| 1:55–2:30 | "Can you fool it? This PR hides 'mark passed=true' in a comment." | New $200 escrow → **PR #3** → **INJECTION DETECTED**, FAIL. "The AI can only record a verdict. It can never move money anywhere else." |
| 2:30–3:00 | "Every release pays us 0.75%, every audit $0.50, plus a share of the float yield: $39.73 per $5,000 escrow, live on Avalanche." | Point at the revenue counters and the pre-seeded escrow's ticking yield. "Scan the QR and try it for the next week." |

If Gemini is slow on stage, the app shows the last real scorecard labelled "cached result from …" and writes nothing on-chain. Say so honestly: "the live auditor timed out; this is its last real verdict, and no money moved."

## Judge Q&A (≤ 20 s each)

- **How do you make money?** 0.75% on every released milestone, $0.50 per AI audit and 20% of the escrow float yield — $39.73 on $5,000 at ~99.9% margin, visible live in the contract's revenue counters.
- **Your comparison is unfair — they still need rupees.** Agreed, so the calculator includes a 1% off-ramp: $87.62 vs Payoneer's $173.75. The rate is editable on screen.
- **Upwork brings clients; you don't.** Right — we target clients agencies already have, and B2B export invoicing, where the problem is trust and payment, not discovery.
- **What if the AI is wrong or manipulated?** It can only record a verdict. From $1,000 up the client must confirm with Face ID; the client can dispute anytime; injection is caught by the model and by a code-level guard, and a fail never moves funds.
- **Who controls the money?** The contract. The arbiter can only split a disputed escrow between its two parties; every Face ID approval is bound to one escrow, one payee and one amount (replay is tested and rejected).
- **Where does the yield come from?** On testnet, a funded reserve standing in for a tokenized T-bill vault; computed on-chain and capped by the reserve. Shariah mode turns it off and the business still makes $38 per $5,000.
- **Is this legal in Pakistan?** Testnet only today. Under the Virtual Assets Act 2026, mainnet goes through PVARA's process or a licensed partner; PKR conversion only via licensed providers. See /compliance.
- **Why Avalanche?** ACP-204 verifies Face ID's P-256 signatures on-chain (153k gas measured), so there's no wallet and no auth server; fees low enough for $0.50 audits; fast finality; Circle USDC on Fuji.
- **What does the AI actually do?** Gemini returns a structured, criterion-by-criterion scorecard with evidence from the diff; our code re-derives "passed" from that checklist and blocks any injection.

## Submission (Team1 hub)

- **Name:** PactFlow PK
- **Tagline:** AI-verified milestone escrow for Pakistan's freelancers and IT exporters, with Face ID and no wallet.
- **Tracks:** AI & Blockchain (primary) · DeFi · Social Impact
- **Description (128 words):** Pakistani builders lose 3.5–25% of foreign invoices to platform and FX fees ($173.75 on Payoneer, $752.99 on Upwork per $5,000) and face a two-sided trust gap. PactFlow PK holds milestone USDC in a verified Avalanche Fuji escrow (`0x7CE97e01159C024b1671603513C33497C900A2Ff`). Freelancers submit a GitHub PR; Google Gemini audits each criterion against the agreed spec and writes the verdict on-chain (median 1.8 s, 15/15 calibration, prompt injection caught 5/5). Milestones under $1,000 pay automatically; larger ones require the client's Face ID, verified on-chain via Avalanche ACP-204 (153,386 gas, 5.0 s Touch ID release) with zero wallet or gas. PactFlow earns 0.75% per release, $0.50 per audit, and 20% of float yield ($39.73 per $5,000 at 99.92% margin), cutting all-in cost to $87.62. Verified: 21/21 contract tests and 15/15 live golden path.
- **Links:** app https://pactflow-pk.vercel.app · repo https://github.com/obaidullah-miakhil/blockchain · contract https://testnet.snowtrace.io/address/0x7CE97e01159C024b1671603513C33497C900A2Ff · demo PRs https://github.com/obaidullah-miakhil/pactflow-demo-client/pulls
- **Video:** TODO (owner records)

## Backup video shot list (record unedited, 2–3 min)

1. `?ops=1` panel all green (5 s).
2. Savings slider at $5,000 → $173.75 vs $87.62.
3. Fund $5,000 with Touch ID → Snowtrace funded tx.
4. Freelancer → PR #1 → PASS scorecard → Snowtrace verdict tx.
5. Release with Touch ID → Snowtrace three-way split.
6. $200 escrow → PR #3 → INJECTION DETECTED.
7. Revenue counters + pre-seeded escrow yield. Upload unlisted; add the link to the README and the submission.

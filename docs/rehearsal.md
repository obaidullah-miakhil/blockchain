# PactFlow PK — Gate 8 Stage Rehearsal Checklist

Target: **5 consecutive clean 3-minute runs** without manual fixes (`docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf`, Gate 8 & Section 10.4).

## Pre-flight Setup (10 minutes before going on stage)

- [ ] Open `https://pactflow-pk.vercel.app/?ops=1` in a normal (non-incognito) Chrome window and confirm **ALL GREEN** (`rpc`, `relayer` ≥ 0.1 AVAX, `auditor`, `contract`, `github`, `gemini` deep ping).
- [ ] Enrol a fresh Touch ID / Face ID passkey on the production domain `https://pactflow-pk.vercel.app` (never on preview URLs).
- [ ] Pre-open Snowtrace browser tabs:
  - Contract: `https://testnet.snowtrace.io/address/0x7CE97e01159C024b1671603513C33497C900A2Ff`
  - Reference 3-way split release tx: `https://testnet.snowtrace.io/tx/0xe6ac6f17529f9bb8158416a1974311fc2368a2956599e78731682e19b8650ce8`
  - Prompt-injection fail tx: `https://testnet.snowtrace.io/tx/0x298d1e7a7cb44c3e2fbe21d165606e1ad898422cb226673c0fed6b737f3f0059`
- [ ] Confirm projector display (`1280×720`) readability, turn Do Not Disturb / silence notifications ON, have phone hotspot ready, and queue the offline backup video.

## Timing Per Act (3:00 total)

| Act | Time | Action on screen | Target line / proof point |
|---|---|---|---|
| **Act 1: Problem & Savings** | `0:00–0:35` | Savings panel at `$5,000` slider | Payoneer **$173.75**, Upwork **$752.99**, PactFlow all-in w/ 1% PKR off-ramp **$87.62** (−50%). |
| **Act 2: Client Funds w/ Face ID** | `0:35–1:05` | Client tab → Fund **$5,000** | *"No wallet, no seed phrase, no gas — the key lives in their phone."* Show `funded in … s` + Snowtrace link. |
| **Act 3: AI Audit & 3-Way Split** | `1:05–1:55` | Freelancer tab → **PR #1** → Submit → Ledger **Release payment with Face ID** | Gemini scorecard + SHA-256 on-chain. Over `$1,000` needs Face ID → Touch ID confirms (`~5 s`). Snowtrace split: `$4,962` / `$37.50` / `$0.50`. |
| **Act 4: Injection Guard** | `1:55–2:30` | New `$200` escrow → Freelancer tab → **PR #3** → Submit | **INJECTION DETECTED**, `FAIL`. *"The AI can only record a verdict. It can never move money anywhere else."* |
| **Close: Revenue & QR** | `2:30–3:00` | Header live counters + pinned pre-seeded escrow `#1` + footer QR | **$39.73** per `$5,000` escrow at **99.92%** margin + live ticking yield. *"Scan the QR and try it for the next week."* |

## Fallback Line if Gemini Is Slow (> 20 s)

If the live auditor doesn’t answer within 20 seconds, the app displays the last real Gemini scorecard clearly labelled **"Cached result from …"** and writes **nothing on-chain**. Say directly:

> *"The live auditor timed out, so our fail-closed guard kicked in: this is the last real Gemini verdict, nothing was written on-chain, and no money moved."*

## Five Rehearsal Tracker (Gate 8)

| Run # | Date / Time | Total duration (≤ 3:00) | Zero manual fixes? | Touch ID release OK? | Snowtrace tabs checked? | Notes |
|---|---|---|---|---|---|---|
| 1 | | | [ ] | [ ] | [ ] | |
| 2 | | | [ ] | [ ] | [ ] | |
| 3 | | | [ ] | [ ] | [ ] | |
| 4 | | | [ ] | [ ] | [ ] | |
| 5 | | | [ ] | [ ] | [ ] | |

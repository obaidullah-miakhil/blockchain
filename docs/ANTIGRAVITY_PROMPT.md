# Prompt for Google Antigravity

Paste everything below the line into Antigravity after opening the cloned repo
(`git clone https://github.com/obaidullah-miakhil/blockchain`). Last updated Nov 27, 2026 (late).

---

You are taking over **PactFlow PK**, an AI-verified milestone escrow on Avalanche Fuji, built for the Avalanche Team1 × GDGoC GIKI BASECAMP 2026 hackathon. **Submissions close Nov 29, 2026.** Judging: Technical execution 40%, Innovation 20%, Ecosystem impact 20%, Real-world problem 20%.

**Read first:** `docs/HANDOVER.md` (status, runbook, proof), `CLAUDE.md` (working rules — follow them), `docs/pitch.md` (pitch kit). The plan is `docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf`.

## Where things stand (all verified)

- **Live:** https://pactflow-pk.vercel.app — Vercel project `pactflow-pk`, root directory `web`, auto-deploys on every push to `main`.
- **Contracts (verified on Snowtrace):** PactFlowEscrow `0x7CE97e01159C024b1671603513C33497C900A2Ff`, tUSDC `0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55`.
- **Every Must and Should item in the playbook works live:** passkey escrows, real Gemini audit → on-chain verdict, Face ID release via the gas-sponsor relayer (153,386 gas), three-way fee split, savings calculator, revenue dashboard, injection caught, dispute → arbiter split, refund after deadline, Shariah mode, pre-seeded yield, judge guide, `?ops=1` pre-warm panel, cached-audit fallback, `/api/health`, budget guard, `/compliance`, footer QR.
- **Tests:** contracts 21/21 (`contracts/test-e2e`); live golden path 15/15 (`web/scripts/golden-path.mjs`); live dispute/refund/Shariah 13/13 (`web/scripts/dispute-refund.mjs`); Gemini calibration 15/15 (`web/scripts/calibrate.mts`). Real Touch ID (MacBook) and the owner's phone both work on the production domain.
- **Contracts and ABI are frozen.** Do not change `contracts/src/*`.

## Secrets on your machine

- Pull the server env: `cd web && npx vercel link` (project `pactflow-pk`) then `npx vercel env pull .env.local`. This gives you `AUDITOR_PRIVATE_KEY`, `RELAYER_PRIVATE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL` and the addresses — unless the owner has since marked them "Sensitive" in Vercel (then they can't be pulled; ask the owner).
- `GITHUB_TOKEN` is "Sensitive" in Vercel and cannot be pulled. Locally, without it, GitHub allows 60 requests/hour — enough for testing.
- **`ARBITER_PRIVATE_KEY` and `DEPLOYER_PRIVATE_KEY` are not in Vercel or anywhere you can reach.** So you cannot resolve disputes or run `contracts/script/fuji.sh` against the live contracts. If the owner wants disputes resolvable after the event, the fix is a redeploy with a new arbiter they control — ask first (see task 6).
- Never commit secrets. Real values only in git-ignored `web/.env.local`; never give a key the `NEXT_PUBLIC_` prefix.

## Step 0 — verify the baseline (report results before changing anything)

1. `node -v` (20+), `forge --version`, `anvil --version`, `jq --version`. If Foundry is missing, tell the owner how to install it; don't pipe scripts into a shell without asking.
2. `cd contracts/test-e2e && npm i && npm test` → `21 passed, 0 failed`.
3. `cd web && npm i && npx next typegen && npx tsc --noEmit && npx eslint . && npm run build` → clean.
4. Local dummy-money stack: `bash scripts/local-chain.sh`, then `cd web && npm run dev`, then (inside `web/`) `npm i -D playwright && npx playwright install chromium` and run `node scripts/golden-path.mjs` → `15 passed, 0 failed`, and `node scripts/dispute-refund.mjs` → `13 passed, 0 failed`. The local server allows 5 escrows per visitor per day; restart `npm run dev` between repeated runs.
5. Read-only live check: open `https://pactflow-pk.vercel.app/?ops=1` → **ALL GREEN**.

## What's left — do in this order

1. **Gate 8 support (projector + phone layout).** Screenshot the live site at 1280×720 and at 390×844; fix anything unreadable or overflowing (no horizontal scroll on phones). Keep the four-act demo flow intact: Client fund → Freelancer PR #1 → Release with Face ID → PR #3 injection.
2. **Phase 9 failure drills, locally, documented in `docs/drills.md`:** (a) bad `FUJI_RPC_PRIMARY` → falls back to PublicNode; (b) bad `GEMINI_API_KEY` → labelled cached scorecard, nothing on-chain (`AUDIT_MOCK=0` with a bogus key); (c) cancelled Face ID → escrow unchanged; (d) empty yield reserve → release still succeeds with zero yield (local anvil only); (e) two escrows created at once → both succeed (nonce manager). Record what happened; fix only what fails.
3. **Week-long monitoring:** a GitHub Actions workflow `.github/workflows/health.yml` that runs every 30 minutes, calls `https://pactflow-pk.vercel.app/api/health`, and fails (so GitHub emails the owner) when `ok` is false or the relayer drops below 0.1 AVAX. No secrets needed. The relayer had 0.33 AVAX on Nov 27.
4. **Pitch deliverables from `docs/pitch.md`:** build the five-slide deck (Google Slides is fine) using only the numbers in its table; put the Snowtrace screenshot of the three-way split on slide 3. Help the owner record the unedited 2–3 minute backup video from the shot list, then add the video link to `README.md` (replace "Video: TBD") and to the submission text.
5. **Submission (owner submits on the Team1 hub before Nov 29):** finalize the submission text in `docs/pitch.md` (name, tagline, tracks, description, links, video). Re-check every claim against what's live; never claim mainnet, real USDC volume, x402, ERC-4337, CCTP or customers. Only add "built with Google Antigravity" if you actually build part of the product here — then it's true, and say which part.
6. **Only if the owner asks: arbiter redeploy.** A new `ARBITER` address the owner controls means redeploying both contracts (`contracts/script/fuji.sh deploy|reserve|preseed|smoke` with fresh funded keys), updating the three `NEXT_PUBLIC_*` vars in Vercel, and re-recording the proof transactions in the README. Show every command and wait for the owner's OK before any Fuji transaction.
7. **Could tier (only if everything above is done):** PDF receipt per released escrow (spec hash, deliverable hash, verdict and release tx). Skip x402, ERC-4337 and CCTP.

## After judging (remind the owner)

Delete the Gemini key (it was pasted in a chat), the Vercel deploy token `pactflow-deploy` and the GitHub token; enable 2FA on Vercel; rotate the testnet keys if the app stays up. The GitHub token expires in about 30 days — renew it if the app must keep working.

## Hard rules

- Contracts and ABI frozen; the balance-invariant test must stay green.
- Don't rewrite the tested playbook code (`web/lib/{chain,auditor,webauthn,fees,abi}.ts`, `web/app/api/*`) without a stated reason.
- `AUDIT_MOCK` is local-only — never set it on Vercel; mock reports stay labelled `[MOCK AUDIT]`. Cached scorecards must always be real Gemini output, clearly labelled, and never written on-chain.
- Passkeys are bound to `pactflow-pk.vercel.app`; never demo from preview URLs.
- Show the exact command and get the owner's OK before any Fuji transaction (including running the live test scripts).
- After each step: tsc, eslint, build, local golden path; commit with a clear message; push to `main` (Vercel redeploys); then check `/?ops=1` and give a short status: done, next, blockers.

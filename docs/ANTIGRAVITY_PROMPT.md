# Prompt for Google Antigravity

Paste everything below the line into Antigravity after opening the cloned repo
(`git clone https://github.com/obaidullah-miakhil/blockchain`).

---

You are taking over **PactFlow PK**, an AI-verified milestone escrow on Avalanche Fuji, built for the Avalanche Team1 × GDGoC GIKI BASECAMP 2026 hackathon (submissions close **Nov 29, 2026**). Judging: Technical execution 40%, Innovation 20%, Ecosystem impact 20%, Real-world problem 20%.

**Read first, in this order:** `docs/HANDOVER.md` (status + runbook), `CLAUDE.md` (working rules — follow them), then the relevant phase in `docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf`.

**Current situation:** there is **no test AVAX and no Gemini API key yet**. Everything must be built and tested on the **local dummy-money stack**: anvil with chain id 43113, the labelled mock auditor (`AUDIT_MOCK=1`) and offline PR fixtures. Do not deploy to Fuji or Vercel until I provide funds and keys, and always show me the exact command and wait for my OK before any Fuji transaction.

**Step 0 — verify the baseline (report results before changing anything):**
1. `node -v` (20+), `forge --version`, `anvil --version`, `jq --version`. If Foundry is missing, tell me how to install it; don't pipe scripts into a shell without asking.
2. `cd contracts/test-e2e && npm i && npm test` → must print `21 passed, 0 failed`.
3. `cd contracts && forge install OpenZeppelin/openzeppelin-contracts@v5.6.1 --no-git && forge build` → clean.
4. `cd web && npm i && npx next typegen && npx tsc --noEmit && npx eslint . && npm run build` → clean.
5. `bash scripts/local-chain.sh`, then `cd web && npm run dev`, then in another terminal `npm i -D playwright && npx playwright install chromium` (inside `web/`) and `node web/scripts/golden-path.mjs` → must print `15 passed, 0 failed`.

**Status update (Nov 27, later):** the app is live on Fuji at https://pactflow-pk.vercel.app with verified contracts, real Gemini, and items 1–3 and 5 below already done (pre-warm panel, cached fallback, `/api/health`, budget guard, judge guide, compliance page, QR, `docs/pitch.md`). Read `docs/HANDOVER.md` for the current status. Item 4 is done too (`web/scripts/dispute-refund.mjs`, 13/13 live). Remaining: the manual Gate 8/9 checks, video and submission.

**Original task list (in this order; Should items before Could; stop and fix if the golden path breaks):**
1. **Phase 8 demo safety:** a `?ops=1` pre-warm panel (pings RPC, Gemini and GitHub; shows relayer AVAX balance and yield reserve), and a cached-audit fallback: if the auditor doesn't answer within 20 s, show the last real scorecard for that PR, clearly labelled "cached result from HH:MM", and write nothing on-chain. Never fake a verdict.
2. **Phase 9 hardening:** a `/api/health` route (RPC block, relayer AVAX, yield reserve, auditor status); a budget guard in `/api/escrow/create` (refuse when the relayer has < 0.3 AVAX; 5 escrows per IP per day); a judge-mode "Try it in 90 seconds" guide in the UI; a compliance one-pager page (testnet only; mainnet via PVARA-licensed partners) linked from the footer and README.
3. **Phase 8 polish:** a QR code to the app in the footer; check the layout at 1280×720 and on a phone (panels stack below 768 px); every on-chain action links to Snowtrace.
4. Extend `web/scripts/golden-path.mjs` to cover dispute → arbiter split and refund-after-deadline (use anvil time travel via `evm_increaseTime`).
5. **Phase 10 prep:** draft the five-slide deck outline and the 3-minute four-act stage script from playbook section 10 as `docs/pitch.md`. Use only numbers from the playbook or from our own tests, and mark anything not yet live (Fuji, Vercel, real Gemini) as TODO.

**Hard rules:**
- Never commit secrets. Real values go only in `web/.env.local` (git-ignored). Anvil dev keys go in `web/.env.development.local`, which `scripts/local-chain.sh` generates.
- Contracts and ABI are frozen. Don't edit `contracts/src/*`. If a change is truly unavoidable, rerun the 21 tests, regenerate `web/lib/abi.ts` (playbook Phase 3 step 5), and tell me it needs a redeploy.
- Don't rewrite the playbook's tested code (`web/lib/{chain,auditor,webauthn,fees,abi}.ts`, `web/app/api/*`) without a stated reason.
- `AUDIT_MOCK` is for local testing only and must never be set on Vercel. Mock reports must stay labelled `[MOCK AUDIT]`.
- README, deck and pitch claim only what's actually live.
- After each step: run tsc, eslint, build and the golden path; commit with a clear message; push; and give me a short status (done, next, blockers).

**When I provide AVAX, a Gemini key and Vercel access**, follow "Going live on Fuji" in `docs/HANDOVER.md`: fresh `cast wallet new` keys, faucet funding, then `contracts/script/fuji.sh deploy|reserve|preseed|smoke` with my OK for each step, Gemini calibration (5 runs of each demo PR), and a Vercel deploy with root directory `web` on the permanent production domain.

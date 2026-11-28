# Prompt for Google Antigravity — unattended overnight run

Open the cloned repo (`git clone https://github.com/obaidullah-miakhil/blockchain`) in Antigravity and paste everything below the line. Last updated Nov 27, 2026 (night).

---

You are taking over **PactFlow PK** (AI-verified milestone escrow on Avalanche Fuji) for an **unattended overnight session**. The owner is asleep. Work through the phases below on your own, in order, without asking questions. When something needs a decision, pick the safest reasonable option, write it down in the night report, and keep going. Hackathon: Avalanche Team1 × GDGoC GIKI BASECAMP 2026; submissions close **Nov 29, 2026**; judging is Technical execution 40%, Innovation 20%, Ecosystem impact 20%, Real-world problem 20%.

## Read first

`docs/HANDOVER.md` (status, runbook, proof) → `CLAUDE.md` (working rules — follow them) → `docs/pitch.md` → the relevant phase of `docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf`.

## Where things stand (verified on Nov 27)

- Live: https://pactflow-pk.vercel.app (Vercel project `pactflow-pk`, root `web`, auto-deploys from `main`).
- Contracts verified on Snowtrace: PactFlowEscrow `0x7CE97e01159C024b1671603513C33497C900A2Ff`, tUSDC `0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55`.
- Every Must and Should item in the playbook works live. Tests: contracts 21/21; live golden path 15/15; live dispute/refund/Shariah 13/13; Gemini calibration 15/15. Real Touch ID and a phone both work on the production domain.

## Overnight safety rules (these override everything else)

1. **Work on a branch, never on `main`.** First: `git checkout -b night-build` (or check out `night-build` if it exists). Commit and push only to `night-build`. Never merge, rebase or push to `main` — the owner reviews and merges in the morning. Pushing to `main` would redeploy the live site that judges use.
2. **No Fuji transactions of any kind.** Do not run `contracts/script/fuji.sh`, `cast send`, or the live test scripts (`golden-path.mjs` / `dispute-refund.mjs` against the production URL — they create real escrows). The only live checks allowed are read-only: loading pages, `GET /api/health`, `/?ops=1`.
3. **No secrets needed, none created.** Use the local dummy-money stack only (anvil dev keys + mock auditor). Don't run `vercel env pull`, don't ask for keys, never commit anything from a `.env*` file. Never give any value the `NEXT_PUBLIC_` prefix unless it is public.
4. **Contracts and ABI are frozen.** Never edit `contracts/src/*` or `web/lib/abi.ts`. The 21 contract tests must stay green.
5. **Don't rewrite the playbook's tested code** (`web/lib/{chain,auditor,webauthn,fees,abi}.ts`, `web/app/api/*`) unless a phase below asks for it or a test proves a bug; say why in the commit.
6. **Never fake results.** `AUDIT_MOCK` stays local-only; mock reports stay labelled `[MOCK AUDIT]`; cached scorecards must be real and labelled. README, deck and submission claim only what is live.
7. **Time-box.** If a task is still failing after ~45 minutes of real attempts, revert your partial changes for it, record what you tried in the night report, and move to the next task. Never leave the branch broken.

## The loop for every task

1. Make the change.
2. Run the checks: `cd web && npx tsc --noEmit && npx eslint . && npm run build`; with the local stack up, `node scripts/golden-path.mjs` (15/15) and `node scripts/dispute-refund.mjs` (13/13). Restart `npm run dev` between repeated runs — the server allows 5 escrows per visitor per day.
3. If green: commit with a clear message and `git push -u origin night-build`. If red: fix or revert.
4. Append a line to `docs/NIGHT_REPORT.md`: time, task, result, commit hash, anything the owner must decide.

## Phase 0 — baseline (do not change code until this passes)

1. `node -v` (20+), `forge --version`, `anvil --version`, `jq --version`. If Foundry is missing, try the official installer only if Antigravity's environment already allows it; otherwise note it in the report and skip the steps that need anvil.
2. `cd contracts/test-e2e && npm i && npm test` → `21 passed, 0 failed`.
3. `cd web && npm i && npx next typegen && npx tsc --noEmit && npx eslint . && npm run build` → clean.
4. Local stack: `bash scripts/local-chain.sh`, then `cd web && npm run dev` (leave running), then in `web/`: `npm i -D playwright && npx playwright install chromium`, `node scripts/golden-path.mjs` → 15/15, `node scripts/dispute-refund.mjs` → 13/13 (takes ~6 minutes).
5. Read-only live check: `curl -s https://pactflow-pk.vercel.app/api/health` → `"ok":true`. Record the relayer balance (0.33 AVAX on Nov 27).
6. Create `docs/NIGHT_REPORT.md` with these baseline results.

## Phase 1 — layout check (Gate 8 support)

Screenshot the local app with Playwright at 1280×720 (projector) and 390×844 (phone), including the Freelancer tab with a scorecard and the ledger with several escrows. Fix anything clipped, overlapping, unreadable at projector distance, or causing horizontal scroll on the phone. Save before/after screenshots in `docs/screenshots/`.

## Phase 2 — failure drills (playbook P9 step 4), local only

Run each drill against the local stack and document it in `docs/drills.md` (what you did, what happened, pass/fail):
(a) bad `FUJI_RPC_PRIMARY` → the server falls back to the next RPC; (b) a bogus `GEMINI_API_KEY` with `AUDIT_MOCK=0` → labelled cached scorecard, nothing written on-chain (check `getEscrow(id).auditCount` with `cast call`); (c) cancelled Face ID (Playwright virtual authenticator with `isUserVerified: false`) → escrow unchanged; (d) empty yield reserve (fresh local deploy without `fuji.sh reserve`) → release still succeeds with zero yield; (e) two escrows created at the same time → both succeed. Fix only what fails, following rule 5.

## Phase 3 — monitoring for the judging week

Add `.github/workflows/health.yml`: a schedule every 30 minutes plus `workflow_dispatch`, calling `https://pactflow-pk.vercel.app/api/health` with `curl` + `jq`. Fail the job when `ok` is not true or the relayer balance is below 0.1 AVAX (parse the number from `checks.relayer.detail`), so GitHub emails the owner. No secrets. Note in the report that scheduled workflows only run once this is merged to `main`.

## Phase 4 — pitch materials

1. From `docs/pitch.md`, build a five-slide deck as `docs/deck.md` (Markdown slides; one H1 per slide, speaker notes under each). Use only numbers from the table in `docs/pitch.md`, each with its source. Slide 3 must reference the Snowtrace three-way-split transaction.
2. Polish the submission text in `docs/pitch.md` (≤150 words) and add a "Video: TODO (owner records)" line. Don't change any numbers.
3. Write `docs/rehearsal.md`: a checklist for the owner's five Gate 8 rehearsals (pre-warm panel, Snowtrace tabs, fallback line if Gemini is slow, timing per act).

## Phase 5 — UI enhancement (last phase; only start once phases 0–4 are done or time-boxed)

Goal: make the app look like a polished product on a projector and a phone, without changing what it does. Ideas, in priority order:
1. **Visual polish:** a consistent spacing/type scale; stronger hierarchy in the header (logo mark + name); readable money figures; consistent button styles and focus rings; good dark mode (check contrast ≥ 4.5:1 for text).
2. **Escrow lifecycle stepper** on each ledger row (Funded → Audited → Released / Disputed → Resolved / Refunded) using the existing status data.
3. **Scorecard presentation:** clearer pass/fail per criterion, a score bar, the deliverable hash collapsible, a "copy" button for hashes.
4. **Loading and empty states:** skeletons while the ledger loads, friendly empty state, and an inline progress line for multi-step actions (the existing step texts stay).
5. **Count-up animation** on the revenue counters when they change (respect `prefers-reduced-motion`).
6. **Link previews:** favicon, `app/icon`, and Open Graph/Twitter metadata with a generated OG image (title, one-liner, "Live on Avalanche Fuji") so the submission link looks good when shared.
7. **Accessibility:** labels on every input, `aria-live` for status messages, keyboard navigation through the tabs and ledger buttons.

UI constraints — the test scripts select these, so **keep them exactly** (or update both scripts in the same commit and keep the checks equally strict):
- Buttons: `Create my passkey with Face ID`, `Fund $…` (starts with "Fund $"), `Submit for AI audit`, `Release payment with Face ID`, `Dispute`, `Refund`, the tab buttons whose accessible names are `client` and `freelancer`, and the PR chips containing `PR #1`, `PR #2`, `PR #3`.
- Labels: `Amount (test USDC)`, `Deadline (days)`, `Escrow #`, `GitHub pull request URL`, and a checkbox label containing `Shariah mode`.
- Texts: `funded in` (with `#<id>`), `release confirmed in`, `dispute confirmed in`, `refund confirmed in`, `waiting for the client`, `Released automatically`, `INJECTION DETECTED`, the verdict chips `PASS` / `FAIL`, `Cached result from`.
- Structure: each ledger row is an `<li>` containing a `<span>` whose text is exactly `#<id>`; the escrow-flow panel is a `<section>` that contains the freelancer tab button; the revenue counters are inside `<header>` and show GMV formatted like `$5,400.00`.
- Keep the savings calculator's numbers identical ($173.75 / $87.62 at $5,000) and keep the footer QR and Compliance link.

Commit each enhancement separately, with before/after screenshots in `docs/screenshots/`, and run the full check loop after each one.

## Finish

When everything is done (or time-boxed), make sure `night-build` is green and pushed, then complete `docs/NIGHT_REPORT.md` with:
- a summary table of phases and results with commit hashes;
- exactly what the owner should do in the morning: review the diff (`git diff main...night-build`), merge `night-build` into `main` (Vercel redeploys), then check `/?ops=1` on the live site and run one real Touch ID flow;
- anything that needs the owner (decisions, failures, ideas you didn't implement);
- reminders: record the backup video, submit on the Team1 hub before Nov 29; after judging delete the Gemini key, the Vercel deploy token and the GitHub token, enable 2FA on Vercel; the arbiter key is not available, so disputes can't be resolved unless the owner asks for a redeploy with a new arbiter.

Then stop.

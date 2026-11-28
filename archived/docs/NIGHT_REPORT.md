# PactFlow PK — Night Build Report (Nov 28, 2026)

Branch: `night-build` (branched from `origin/main` at `176149b`). No Fuji transactions executed; all testing ran on the local dummy-money stack (`anvil` chain ID `43113`, `AUDIT_MOCK=1`, offline PR fixtures).

## Phase 0 — Baseline results (02:38 PKT)

- **Tools:** `node v26.12.0`, `forge 1.10.1-Homebrew`, `anvil 1.10.1-Homebrew`, `cast 1.10.1-Homebrew`, `jq-1.7.1-apple`
- **Contracts E2E (`contracts/test-e2e`):** **21 passed, 0 failed** (`MockUSDC` 5,023 B, `PactFlowEscrow` 12,455 B; Face ID release gas on local Foundry 1.10.1 anvil: `150562`)
- **Web build checks (`web/`):** `npx next typegen`, `npx tsc --noEmit`, `npx eslint .`, `npm run build` — **all passed cleanly**
- **macOS portability fix before local stack run:** `contracts/script/fuji.sh` line 13 (`setenv()`) used GNU-only `sed -i "s|...|...|"` which failed on macOS BSD `sed` (`sed: eb/.env.development.local: No such file or directory`). Updated to portable `sed -i.bak ... && rm -f "$ENV_FILE.bak"`.
- **Local stack E2E:**
  - `web/scripts/golden-path.mjs`: **15 passed, 0 failed**
  - `web/scripts/dispute-refund.mjs`: **13 passed, 0 failed**
- **Live read-only check (`https://pactflow-pk.vercel.app`):**
  - `/`, `/compliance`, `/lab`, `/?ops=1`, `/api/health`: all HTTP `200`
  - `GET /api/health`: `{"ok":true}` at `2026-11-27T21:30:29.316Z` — `rpc` block `61733065` (124 ms), `relayer` `0.3300 AVAX`, `auditor` `0.0500 AVAX`, `contract` yield reserve `$999.99988`, `9` escrows, revenue `$46.350022`, `github` `4980/5000` requests left, `gemini` configured (`gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-3.6-flash`).

## Task log

| Time (PKT) | Phase / Task | Result | Commit | Owner decisions / notes |
|---|---|---|---|---|
| 02:38 | Phase 0 — Baseline verification & macOS `fuji.sh` `sed` fix | Pass (`21/21`, `15/15`, `13/13`, live health `ok:true`) | `7ab793a` | Fixed GNU-only `sed -i` in `contracts/script/fuji.sh` (`sed -i.bak` + cleanup) so `local-chain.sh` works on macOS too; review diff in morning |
| 03:02 | Phase 1 — Layout check (`1280×720` & `390×844`) & fixes | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`) | `9d00739` | Fixed mobile header truncation, `fair comparison` badge wrapping, `390px` ledger row wrap, `<12px` text sizes, and `JudgeGuide` density; screenshots in `docs/screenshots/` |
| 03:22 | Phase 2 — Local failure drills (a–e) & concurrency/fallback fixes | Pass (5/5 drills, `tsc`/`eslint`/`build`, `15/15`, `13/13`) | `57528f3` | Documented in `docs/drills.md`. Fixed `EscrowFlow.tsx` `AUDITOR_DOWN` to catch Gemini 400 invalid-key responses and `api/escrow/create` concurrent allowance/receipt/ID bugs |
| 03:24 | Phase 3 — Judging week health workflow (`.github/workflows/health.yml`) | Pass (`curl`+`jq` live `0.3300 AVAX`, mock fail cases verified, `tsc`/`eslint`/`build`, `15/15`) | `2683662` | **Important:** GitHub Actions scheduled workflows (`*/30 * * * *`) only run once this workflow is merged into `main` |
| 03:27 | Phase 4 — Pitch deck (`docs/deck.md`), submission polish (`docs/pitch.md`), rehearsal checklist (`docs/rehearsal.md`) | Pass (`5 slides`, `128 words`, `tsc`/`eslint`/`build`, `15/15`; `13/13` unchanged since `57528f3`) | `6c8a774` | Polished submission description to 128 words (≤150) and added `Video: TODO (owner records)`; all deck numbers sourced from `docs/pitch.md` |
| 03:38 | Phase 5.1 — Visual polish (brand shield logo, Geist font, contrast ≥4.5:1, focus rings) | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`, `ui1` screenshots) | `bf1a500` | Before/after screenshots saved in `docs/screenshots/ui1-*` |
| 03:47 | Phase 5.2 — Escrow lifecycle stepper on each ledger row | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`, `ui2` screenshots) | `8b8e5ec` | Added status-aware stepper (`Funded → Audited → Released` / `Disputed → Resolved` / `Refunded`); before/after screenshots in `docs/screenshots/ui2-*` |
| 03:57 | Phase 5.3 — Scorecard presentation (criterion cards, score bar, collapsible hashes + copy button) | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`, `ui3` screenshots) | `58f42fe` | Before/after screenshots in `docs/screenshots/ui3-*` |
| 04:07 | Phase 5.4 — Loading skeletons, empty state, and inline action progress lines | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`, `ui4` screenshots) | `c7cbb21` | Before/after screenshots in `docs/screenshots/ui4-*` |
| 04:17 | Phase 5.5 — Count-up animation on GMV, protocol revenue & audit counters (`prefers-reduced-motion` safe) | Pass (`tsc`/`eslint`/`build`, `15/15`, `13/13`, `ui5` screenshots) | `129554d` | Smooth 350ms `requestAnimationFrame` count-up + ledger change trigger; before/after screenshots in `docs/screenshots/ui5-*` |
| 04:24 | Phase 5.6 — Link previews (`opengraph-image`, `twitter-image`, `icon`, OG/Twitter metadata) | Pass (`/icon`, `/opengraph-image`, `/twitter-image` 200 PNG, `tsc`/`eslint`/`build`, `15/15`, `13/13`) | `5653e92` | Kept `favicon.ico`, added `metadataBase` + OG/Twitter tags in `layout.tsx`, verified meta on `/` & `/compliance`; screenshots in `docs/screenshots/ui6-*` |
| 04:32 | Phase 5.7 — Accessibility (linked labels, live regions, `aria-pressed` + Left/Right keyboard role switcher) | Pass (`a11y DOM + ArrowLeft/ArrowRight` 0 errors, `tsc`/`eslint`/`build`, `15/15`, `13/13`) | `6098873` | Kept native `<button>` role on `client`/`freelancer` buttons (not `role="tab"`) so accessible names & selectors stay intact; screenshots in `docs/screenshots/ui7-*` |
| 04:35 | Night Build Initial Finish — Final verification & initial report | Pass (`21/21` contracts, live `/api/health` `ok:true`) | `27e519f` | Clean working tree prior to UI replacement phase |
| 04:37 | UI Step 1 — Design foundation, System/Light/Dark theme engine & mobile detection | Pass (`tsc`/`eslint`/`build`, `13/13` static routes) | `85ce240` | Tailwind v4 `@custom-variant dark`, anti-FOUC inline `<head>` script, `ThemeProvider`, `ViewportProvider`, >=16px mobile inputs; [UI_REDESIGN_PLAN.md](UI_REDESIGN_PLAN.md) |
| 04:40 | UI Step 2 — Unified `AppShell`, frosted telemetry header, footer, `JudgeGuide`, `OpsPanel` | Pass (`tsc`/`eslint`/`build`) | `2d81596` | Consistent nav (`Cockpit`, `Compliance`, `Passkey Lab`) & theme toggle across all pages |
| 04:49 | UI Step 3 — Complete Settlement Cockpit replacement (`/`) | Pass (`tsc`/`eslint`/`build`) | `0052ada` | Replaced `Savings`, `EscrowFlow`, `PasskeyAction`, `Ledger`, and `Cockpit`; added 4-step pipeline, `Continue to AI Audit →`, filterable ledger, and mobile bottom dock |
| 04:50 | UI Step 4 — Complete `/compliance` and `/lab` page replacements | Pass (`tsc`/`eslint`/`build`) | `96af5b4` | Wrapped both secondary pages in unified `AppShell` with Light/Dark/System support |
| 04:57 | UI Step 5 — Multi-theme (`System`/`Light`/`Dark`), desktop/mobile visual & DOM audit | Pass (`0` overflow, `>=16px` mobile inputs, `15/15` golden path) | `0bfb00f` | Fixed mobile header height, 4-step horizontal snap carousel guide, mobile pipeline short labels, and fixed backdrop gradient; screenshots `docs/screenshots/redesign-*` |
| 05:04 | UI Step 6 — Final full regression (`dispute-refund`, `contracts/test-e2e`, build) | Pass (`15/15`, `13/13`, `21/21`, `tsc`/`eslint`/`build`) | — | Complete UI replacement verified end-to-end across desktop, mobile, light, dark, and system themes |
| 09:16 | Final Product Polish — Landing (`/`), uncluttered `/app`, Project Manual PDF, & Updated Submission PDF | Pass (`15/15`, `13/13`, `21/21`, `14/14` routes built, `/PactFlowPK_Project_Manual.pdf` HTTP `200`) | HEAD | Separated concise Landing (`/`, `Go to App →` in hero & top-right header, `< 2 lines` per pillar, `Project Manual (PDF)` in header & hero) from uncluttered `/app`; stripped verbose developer boilerplate; fixed Next.js `Activity` mode single-`<header>` selector; generated `web/public/PactFlowPK_Project_Manual.pdf`, `docs/PactFlowPK_Project_Manual.pdf`, and updated `docs/PactFlowPK_Final_Submission.pdf` |

## Morning Review & Ship Runbook

1. **Inspect the branch diff before merging:**
   ```bash
   git checkout main
   git fetch origin
   git diff origin/main...night-build --stat
   git log --oneline origin/main..night-build
   ```
   Key behavioral diffs to review carefully:
   - `contracts/script/fuji.sh` (`7ab793a`): portable `sed -i.bak ... && rm -f "$ENV_FILE.bak"` for macOS BSD `sed`.
   - `web/app/components/EscrowFlow.tsx` (`57528f3`, `58f42fe`, `c7cbb21`, `6098873`): expanded `AUDITOR_DOWN` error matching for Gemini HTTP 400 / invalid-key responses so cached real scorecards display cleanly; enhanced scorecard UI & accessibility attributes while keeping all existing text/button selectors intact.
   - `web/app/api/escrow/create/route.ts` (`57528f3`): added in-process `withTxLock` mutex, `allowance < amount` check (`maxUint256` approval when needed), `rc.status !== 'success'` check, and `EscrowFunded` event log decoding for `escrowId`.
   - `.github/workflows/health.yml` (`2683662`): 30-minute health check against `https://pactflow-pk.vercel.app/api/health` (fails if `.ok != true` or parsed relayer balance `< 0.1 AVAX`).

2. **Merge and deploy:**
   ```bash
   git merge --no-ff night-build
   git push origin main
   ```
   - Pushing `main` triggers Vercel's production deploy for `https://pactflow-pk.vercel.app` and activates the `.github/workflows/health.yml` cron schedule (GitHub Actions only runs scheduled workflows from the default branch).

3. **Verify live production site (after Vercel build completes):**
   - Open `https://pactflow-pk.vercel.app/?ops=1` in Chrome and verify every check is **ALL GREEN** (at `2026-11-27T23:33:50Z`, `GET /api/health` reported `ok: true`, `rpc` block `61737565`, `relayer` `0.3300 AVAX`, `auditor` `0.0500 AVAX`, `contract` yield reserve `$999.99988`, `9` escrows, revenue `$46.350022`, `github` `5000/5000` requests left).
   - Enrol/test a real MacBook Touch ID passkey on `https://pactflow-pk.vercel.app` (never on preview URLs — passkeys bind to the hostname).
   - Spot-check `/icon`, `/opengraph-image`, `/twitter-image`, `/compliance`, and `/lab` on `https://pactflow-pk.vercel.app`.
   - Run through the 5 rehearsals in `docs/rehearsal.md` using `docs/deck.md` and `docs/pitch.md`.

## Decisions, Fixed Bugs & Untouched Boundaries

- **Untouched boundaries verified (`git diff --stat origin/main...night-build`):** `contracts/src/*`, `web/lib/abi.ts`, `web/lib/chain.ts`, `web/lib/auditor.ts`, `web/lib/webauthn.ts`, `web/lib/fees.ts`, and `.env*` were not modified. Contracts still build cleanly (`Solc 0.8.24`) and pass `contracts/test-e2e` (`21 passed, 0 failed`, Face ID release gas `150562` on anvil).
- **Bug fixes made during local failure drills (`docs/drills.md`):**
  - *Drill (b):* With a bogus `GEMINI_API_KEY`, Google returns HTTP 400 (`API_KEY_INVALID`). Expanded `AUDITOR_DOWN` regex in `EscrowFlow.tsx` so the client falls back cleanly to the labelled cached Gemini scorecard with zero on-chain writes.
  - *Drill (e):* Concurrent `POST /api/escrow/create` calls previously raced on `approve(amount)` (a `$200` call could overwrite a `$5,000` allowance) and ignored `status: 0x0` receipts while returning pre-mine simulated IDs. Fixed with `withTxLock`, conditional `maxUint256` approval, explicit receipt status checks, and `EscrowFunded` log decoding.
- **Role-switcher accessibility choice (`Phase 5.7`):** Used `aria-pressed` plus `ArrowLeft`/`ArrowRight` focus movement on native `<button>` controls instead of `role="tab"`, preserving Playwright/accessibility button semantics (`client` / `freelancer`).
- **Count-up preference (`Phase 5.5`):** `useCountUp` in `RevenueBar.tsx` checks `prefers-reduced-motion: reduce` and jumps directly when reduced motion is enabled.
- **Theme & mobile architecture (`UI Steps 1–5`):** Implemented zero-FOUC pre-paint `System` / `Light` / `Dark` theme switching (`ThemeProvider` + Tailwind v4 `@custom-variant dark`) and pre-paint mobile/coarse-pointer detection (`ViewportProvider`), giving mobile devices a dedicated mobile-ordered cockpit (Settlement -> Ledger -> Savings + floating bottom dock) and >=16px inputs across `/`, `/compliance`, and `/lab`.

## Owner Reminders (Action Required Before Submission)

- **Record backup video:** `docs/pitch.md` currently has `- **Video:** TODO (owner records)`. Record the 7-shot unedited backup video listed in `docs/pitch.md`, upload unlisted, and add the link to `README.md` and the submission form.
- **Submit before hackathon deadline:** Submissions for Avalanche Team1 × GDGoC GIKI BASECAMP 2026 close **Nov 29, 2026** (judging: Technical execution 40%, Innovation 20%, Ecosystem impact 20%, Real-world problem 20%). `docs/pitch.md` has a 128-word Team1 hub description ready to paste.
- **Rotate / revoke exposed or temporary credentials after judging:**
  - Delete the **Gemini API key** pasted earlier in chat at `https://aistudio.google.com/apikey` after judging and create a new one if needed.
  - Revoke any temporary **Vercel deployment token** if used, and note the fine-grained `GITHUB_TOKEN` in Vercel expires ~30 days after Nov 27 (`docs/HANDOVER.md`).
- **Enable 2FA on Vercel:** The Vercel dashboard screenshot showed the `Enable 2FA` banner (`vercel.com/obaidullah-miakhils-projects`); turn on 2FA to protect project env vars.
- **Back up `ARBITER` and `DEPLOYER` private keys:** As noted in `docs/HANDOVER.md`, those keys only live in the original cloud session — back them up before closing access, since disputes on the deployed contract cannot be resolved without the `ARBITER` key.


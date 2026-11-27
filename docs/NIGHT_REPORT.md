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
| 04:32 | Phase 5.7 — Accessibility (linked labels, live regions, `aria-pressed` + Left/Right keyboard role switcher) | Pass (`a11y DOM + ArrowLeft/ArrowRight` 0 errors, `tsc`/`eslint`/`build`, `15/15`, `13/13`) | pending | Kept native `<button>` role on `client`/`freelancer` buttons (not `role="tab"`) so accessible names & selectors stay intact; screenshots in `docs/screenshots/ui7-*` |

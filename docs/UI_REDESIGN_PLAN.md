# PactFlow PK — Complete UI Replacement Plan (6 Steps)

Goal: Replace the entire PactFlow PK frontend page by page (`/`, `/compliance`, `/lab`, `/?ops=1`) with an original, seamless Swiss-Emerald settlement studio supporting automatic System + manual Light/Dark themes, fluid step transitions, and mobile-first device detection with dedicated mobile ergonomics and typography.

Non-negotiable engineering boundaries:
- Keep all smart contracts (`contracts/src/*`), frozen ABI (`web/lib/abi.ts`), server routes, and WebAuthn/chain/fee math (`web/lib/*`) intact.
- Preserve every semantic test selector and status contract verified by `web/scripts/golden-path.mjs` (`15/15`) and `web/scripts/dispute-refund.mjs` (`13/13`).
- Stay on branch `night-build`; verify locally on `anvil` (`43113`) with `AUDIT_MOCK=1`; zero Fuji transactions.

## 6-Step Execution Sequence

1. **Step 1 — Design Foundation, Theme Engine & Mobile Detection:**
   - Replace `web/app/globals.css` with Tailwind v4 `@custom-variant dark`, semantic light/dark design tokens, fluid mobile typography rules (including 16px mobile inputs to prevent iOS auto-zoom), keyframe transitions, and `prefers-reduced-motion` support.
   - Update `web/app/layout.tsx` with an inline pre-paint `<head>` script resolving `localStorage` / OS `prefers-color-scheme` theme (`system` | `light` | `dark`) and viewport/UA device class (`mobile` | `desktop`) before first paint (`suppressHydrationWarning`).
   - Build `ThemeProvider.tsx` (`useSyncExternalStore` + `matchMedia` listener + `<ThemeToggle />`) and `ViewportProvider.tsx` (responsive + coarse pointer + UA device detection + mobile workspace filter state).
   - Gate: `npx next typegen && npx tsc --noEmit && npx eslint . && npm run build`.

2. **Step 2 — Unified AppShell, Live Telemetry Header, Footer, Onboarding & Ops:**
   - Create `web/app/components/AppShell.tsx` to unify header, navigation (`Cockpit`, `Compliance`, `Passkey Lab`), theme toggle, and QR footer across all pages (`/`, `/compliance`, `/lab`).
   - Replace `RevenueBar.tsx` with the global telemetry header (keeping `<header>` live `GMV settled`, `Protocol revenue`, `AI audit fees` with `useCountUp`, live block link, and network status).
   - Replace `OpsPanel.tsx` (`?ops=1` diagnostics) and `JudgeGuide.tsx` (interactive 4-step journey strip with collapsible toggle).
   - Gate: `npx tsc --noEmit && npx eslint . && npm run build`.

3. **Step 3 — Complete Settlement Cockpit Replacement (`/`):**
   - Replace `Savings.tsx` (invoice comparison studio + stacked unit-economics bar, retaining editable rates and `fair comparison` callout).
   - Replace `EscrowFlow.tsx` (continuous 3-stage pipeline header, sliding Client/Freelancer role switcher with Left/Right keyboard support, quick amount presets, Shariah card toggle, seamless post-funding handoff to Freelancer audit, AI Scorecard + collapsible SHA-256 copy cards).
   - Replace `Ledger.tsx` & `PasskeyAction.tsx` (filterable escrow cards with status timelines, live yield, and 3-step inline Face ID relay feedback).
   - Replace `Cockpit.tsx` (adaptive desktop 3-column bento + mobile-first ordering placing Settlement first, followed by Ledger & Calculator, plus floating mobile dock).
   - Gate: `npx tsc --noEmit && npx eslint . && npm run build`.

4. **Step 4 — Secondary Pages Complete Replacement (`/compliance` & `/lab`):**
   - Replace `web/app/compliance/page.tsx` inside `AppShell` with trust-boundary guardrail matrix, PVARA / Virtual Assets Act 2026 compliance path, cryptographic proof flow, and live Fuji verification links.
   - Replace `web/app/lab/page.tsx` inside `AppShell` with structured 3-step biometric workbench (`Enrol`, `Sign 0x…`, `Simulate release`) and live formatted output console.
   - Gate: `npx tsc --noEmit && npx eslint . && npm run build`.

5. **Step 5 — Cross-Page Theme, Mobile & Visual Verification:**
   - Start local stack (`bash scripts/local-chain.sh`) + `npm run dev`.
   - Verify Light, Dark, and System auto-switching across `/`, `/compliance`, `/lab`, and `/?ops=1`.
   - Verify desktop (`1280×720`) & mobile (`390×844` coarse-pointer mobile UA) device detection, zero horizontal overflow, mobile fonts, and dock transitions; visually inspect screenshots via `read_file` and refine if needed.

6. **Step 6 — Full E2E Regression & Final Delivery:**
   - Run `golden-path.mjs` (`15/15`), restart dev server, run `dispute-refund.mjs` (`13/13`), re-run `contracts/test-e2e` (`21/21`), final `tsc`/`eslint`/`build`, update `docs/NIGHT_REPORT.md`, commit cleanly per step, and push `night-build`.

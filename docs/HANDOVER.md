# PactFlow PK — handover (Nov 27, 2026)

Read this first, then `CLAUDE.md` (working rules) and the playbook `docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf`.

## Status

| Phase / gate | State | Evidence |
|---|---|---|
| P2 spec + demo material | ✅ Done | `docs/demo-spec.md`; demo repo PRs #1–#3 open at https://github.com/obaidullah-miakhil/pactflow-demo-client |
| P3 contracts + tests (Gate 3, ABI frozen) | ✅ Done | `contracts/test-e2e`: **21 passed, 0 failed**; `forge build` clean (solc 0.8.24, OZ 5.6.1); `web/lib/abi.ts` generated |
| P4 Fuji deploy + verify | ✅ Done | Escrow `0x7CE97e01159C024b1671603513C33497C900A2Ff`, tUSDC `0x7fD225Bdb4862666849493b0d4fbAB7f51CFfE55` — both Verified; $1,000 reserve; pre-seed escrow #1; smoke escrow #2 split $198/$1.50/$0.50 on Fuji |
| P5 Gemini auditor | ✅ Calibrated | `web/scripts/calibrate.mts`: 15/15 as expected, median 1.8 s, `GEMINI_MODEL=gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.6-flash`; code-level injection guard added |
| P6 passkeys + calculator | ✅ Done | Calculator reproduces the section-A table exactly; passkeys work on the production domain with MacBook Touch ID (Chrome) and the owner's phone; device table in README |
| P7 relayer + golden path | 🟢 Passes **live on Fuji** | `ENV_FILE=.env.local node web/scripts/golden-path.mjs https://pactflow-pk.vercel.app`: **15/15** (virtual passkey). Face ID release = 153,386 gas on Fuji. Real Touch ID (MacBook, Chrome) release confirmed on Fuji (escrow #5). Phone tested by the owner too — Gate 7 ✅ |
| P8 cockpit UI | ✅ Done (Gate 8 rehearsal is manual) | Revenue bar, savings, client/freelancer flow, ledger, `/lab`, `?ops=1` pre-warm panel, cached-audit fallback (real Gemini snapshots in `web/lib/audit-snapshots.json`, 20 s fail-closed deadline), demo-PR buttons, footer QR |
| P9 hardening / judge mode | 🟡 Code done | Dispute → arbiter split, refund after deadline and Shariah mode pass live (`web/scripts/dispute-refund.mjs`, 13/13). Judge guide, `/api/health`, budget guard (relayer ≥ 0.05 AVAX, 5 escrows/IP/day, best-effort per instance), `/compliance`. Manual: failure drills, outside test, week-long monitoring |
| P10 pitch / video / submission | 🟡 Drafted | `docs/pitch.md`: numbers table, 5 slides, 3-min script, Q&A, submission text, video shot list. Manual: deck, video, rehearsals, submit by **Nov 29, 2026** |

Live: https://pactflow-pk.vercel.app (Vercel project `pactflow-pk`, root `web`, auto-deploys from `main`). Server env vars are set in Vercel, including a fine-grained public-read-only `GITHUB_TOKEN` (sensitive; added Nov 27, expires in ~30 days — renew before it lapses). The ARBITER and DEPLOYER private keys exist only in the original cloud session — back them up or, if lost, redeploy with a new ARBITER (disputes can't be resolved without it).

## Run everything locally with dummy money (no AVAX, no Gemini key)

Prereqs: Node 20+, Foundry (`forge`, `anvil`, `cast`), `jq`.

```bash
cd contracts/test-e2e && npm i && npm test          # 21 passed, 0 failed
cd contracts && forge install OpenZeppelin/openzeppelin-contracts@v5.6.1 --no-git && forge build
cd web && npm i
bash scripts/local-chain.sh                          # repo root: anvil (chain id 43113) + deploy + reserve + pre-seed
cd web && npm run dev                                # http://localhost:3000
node web/scripts/golden-path.mjs                     # browser E2E (needs: npm i -D playwright && npx playwright install chromium)
```

How the local stack works:
- `scripts/local-chain.sh` starts anvil with **chain id 43113** so the app's Fuji-typed viem clients work unchanged, deploys with the same `contracts/script/fuji.sh` (`SKIP_VERIFY=1`), funds a $1,000 yield reserve and a $5,000 pre-seed escrow, and writes `web/.env.development.local` (git-ignored; Next loads it ahead of `.env.local` in dev). Keys are anvil's public dev keys — worthless.
- `AUDIT_MOCK=1` swaps Gemini for `web/lib/auditor-mock.ts`: deterministic rules, every report labelled `[MOCK AUDIT]`, refuses to run on Vercel. `AUDIT_PR_FIXTURES=../demo/pr-fixtures` makes it read the three demo PRs from disk (refresh with `bash scripts/fetch-pr-fixtures.sh`).
- `NEXT_PUBLIC_RPC_URL` points the browser at anvil.
- Caution: `web/lib/chain.ts` always lists the public Fuji RPC as a fallback. If the local RPC errors, a server transaction can silently go to real Fuji instead. Keep anvil running while the dev server is up.

## Going live on Fuji (when test AVAX is available)

1. Generate fresh testnet wallets: `cast wallet new` × DEPLOYER, AUDITOR, RELAYER, ARBITER, TREASURY, DEMO_FREELANCER, DEMO_CLIENT_REFUND. Put them in `web/.env.local` using the names in `.env.example` plus `*_ADDRESS` and `DEPLOYER_PRIVATE_KEY` (see `contracts/script/fuji.sh`). Wallets generated in the earlier cloud session are unfunded and not carried over — don't look for them.
2. Fund from https://go.team1.network/faucet: RELAYER ≥ 1.5 AVAX, DEPLOYER 0.5, AUDITOR 0.3, ARBITER 0.1 (ask Team1 mentors for a coupon).
3. From the repo root, **with the owner's OK for each**: `bash contracts/script/fuji.sh deploy` → `reserve` → `preseed` → `smoke`, then `status`. Check the Snowtrace "Verified" badge and the $198.00 / $1.50 / $0.50 split.
4. Done: a Face ID release on Fuji used 153,386 gas (local anvil shows ~391k because it lacks the P-256 precompile).
5. Gemini: key from https://aistudio.google.com/apikey into `GEMINI_API_KEY`, confirm the current Flash model ID in AI Studio → `GEMINI_MODEL`. Calibrate (P5 step 5): each demo PR 5×; #1 must pass 5/5, #2 and #3 must fail 5/5.
6. Vercel: import the GitHub repo, **root directory `web`**, add the env vars from X3 (never `AUDIT_MOCK`), deploy to the permanent production domain (e.g. `pactflow-pk.vercel.app`). Passkeys are bound to that hostname.

## Key decisions and deviations from the playbook

- Judging (event page) is **Technical execution 40%**, Innovation 20%, Ecosystem impact 20%, Real-world problem 20% — not "revenue first". Teams are 1–3.
- `contracts/foundry.toml` matches the playbook's Phase 3 block exactly (no `[rpc_endpoints]`).
- `web/tsconfig.json` target is ES2020 (BigInt literals in `webauthn.ts`).
- Passkey RP display name changed from `AegisAgent` to `PactFlow PK` (owner approved; display only).
- Ledger falls back from Multicall3 to individual reads (Multicall3 doesn't exist on a fresh anvil).
- forge-lint style notes (`asm-keccak256`, `screaming-snake-case-immutable`) are intentionally not "fixed": the ABI and contracts are frozen.

## File map (what's new beyond the playbook code)

- `contracts/script/fuji.sh` — deploy / verify / reserve / smoke / preseed / status
- `scripts/local-chain.sh`, `scripts/fetch-pr-fixtures.sh` — local dummy-money stack
- `web/lib/client.ts` (browser chain reads + passkey vault), `web/lib/demo.ts` (demo spec), `web/lib/auditor-mock.ts`
- `web/app/components/*` — cockpit UI; `web/app/lab/page.tsx` — passkey lab
- `web/scripts/golden-path.mjs` — browser E2E of Phase 7.4
- `demo/pactflow-demo-client/` — source of the demo repo and its PRs; `demo/pr-fixtures/` — offline PR snapshots

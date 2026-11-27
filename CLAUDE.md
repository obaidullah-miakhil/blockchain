# PactFlow PK — working rules

The build plan is `docs/PactFlowPK_BASECAMP2026_Build_Playbook.pdf` (10 phases, PKT, Nov 27–28 2026).

## Process
- Work phase by phase. Read the playbook phase before touching its code, and pass that phase's quality gate before moving on.
- Follow the scope ladder (playbook section C): **Must** first, then **Should**, then **Could**. Never start a lower tier while a higher one is broken.
  - Must (06:00 Nov 28): verified escrow on Fuji · create escrow with passkey · AI audit of a real PR → on-chain verdict · Face ID release relayed for free · fee split visible on Snowtrace · savings calculator
  - Should (12:00): live revenue dashboard · prompt-injection PR caught · dispute/refund buttons · judge self-serve mode · Shariah toggle · pre-seeded yield
  - Could: x402 audit API · ERC-4337 · CCTP widget · PDF receipt
- If the golden path (Gate 7) is broken, stop feature work until it works.

## Hard rules
- Never commit secrets. Real values go only in `web/.env.local` (git-ignored). Testnet keys only. Only `NEXT_PUBLIC_*` reaches the browser — never give a key that prefix.
- The ABI is frozen after Gate 3. If a contract changes anyway: rerun the 21 e2e tests, regenerate `web/lib/abi.ts`, redeploy and re-verify on Fuji.
- The balance-invariant test (no leakage) must always pass. Never deploy if it fails.
- Passkeys are bound to the production hostname (rpId). Enrol and demo only on the production domain, never preview URLs.
- Only claim features (README, deck, pitch) that are actually live.
- Show the exact command and get the owner's OK before any Fuji deployment or transaction.
- Don't rewrite the tested playbook code (contracts, test harness, `web/lib/*`, API routes) without a reason.

## Commands
- E2E tests: `cd contracts/test-e2e && npm i && npm test` → `21 passed, 0 failed` (needs `anvil`, or `ANVIL_BIN`)
- Forge build: `cd contracts && forge install OpenZeppelin/openzeppelin-contracts@v5.6.1 --no-git && forge build`
- ABI export (from `contracts/test-e2e` after compiling): Phase 3 step 5 → `web/lib/abi.ts`
- Web: `cd web && npx tsc --noEmit && npm run build`
- Local dummy-money stack: `bash scripts/local-chain.sh` → `cd web && npm run dev` → `node web/scripts/golden-path.mjs` (15 passed, 0 failed)
- Handover status and runbook: `docs/HANDOVER.md`

## Environment notes
- Cloud environment `blockchain` installs Foundry (official GitHub release) and runs `npm i` in `contracts/test-e2e` and `web` at startup.
- `npx tsc --noEmit` needs Next's generated types first: run `npx next typegen` (or `npm run build`) once.
- `AUDIT_MOCK=1` (labelled `[MOCK AUDIT]`) is for local testing only; never set it on Vercel.
- Gas measured on local anvil is higher than on Fuji (no P256VERIFY precompile locally); quote Fuji numbers on stage.

## Event facts (Team1 hub page, Nov 27 2026) — these override the playbook where they differ
- Judging: **Technical execution 40%** · Innovation 20% · Ecosystem impact 20% · Solves a real-world problem 20%. (The playbook assumed "revenue first"; keep the revenue story, but working, verified on-chain tech carries the most weight.)
- Teams of 1–3 (the playbook's tracks A–D get merged). Submissions open Nov 27 – Nov 29, 2026.
- Relevant tracks: DeFi · AI & Blockchain · Social Impact. Faucet: https://go.team1.network/faucet
- Rule 8 (originality): only our own work; Rule 9: never share credentials or code with other teams.

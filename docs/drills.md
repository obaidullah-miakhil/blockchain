# PactFlow PK — Failure Drills (Playbook Phase 9, Step 4)

All drills were executed locally against the dummy-money stack (`anvil` chain ID `43113`, local dev server) with **zero Fuji transactions**.

| Drill | Scenario | Initial run | Fix (if any) | Final result |
|---|---|---|---|---|
| (a) | Bad `FUJI_RPC_PRIMARY` (`http://127.0.0.1:19999`) | Fallback to PublicNode succeeded | None needed | **PASS** |
| (b) | Bogus `GEMINI_API_KEY` with `AUDIT_MOCK=0` | Raw JSON 400 error shown instead of cached scorecard | Expanded `AUDITOR_DOWN` in `web/app/components/EscrowFlow.tsx` | **PASS** |
| (c) | Cancelled Face ID (`isUserVerified: false`) | WebAuthn rejected; on-chain state unchanged | None needed | **PASS** |
| (d) | Empty yield reserve (`yieldReserve == 0`) | Release succeeded with `$0` yield | None needed | **PASS** |
| (e) | Two concurrent `/api/escrow/create` calls | Allowance overwrite reverted tx 2 (`status 0x0`) while returning `200` | Serialized tx queue, `maxUint256` allowance check, receipt status + `EscrowFunded` decode in `web/app/api/escrow/create/route.ts` | **PASS** |

---

## (a) Bad `FUJI_RPC_PRIMARY` → fallback to next RPC

- **Setup & action:** Started `next start -p 3005` using `web/.env.development.local` with `FUJI_RPC_PRIMARY=http://127.0.0.1:19999` (unreachable) and `FUJI_RPC_BACKUP=http://127.0.0.1:8545`. Executed read-only `GET /api/health`.
- **Observed:** `checks.rpc.ok === true`, returning Fuji block `61734302` in `1271 ms`. `viem` failed over from the unreachable primary to `https://avalanche-fuji-c-chain-rpc.publicnode.com` (the second transport in `web/lib/chain.ts`).
- **Note:** Because `web/lib/chain.ts` orders `publicnode.com` ahead of `FUJI_RPC_BACKUP`, on a local-only test `publicnode.com` answers before `FUJI_RPC_BACKUP` (so local-anvil contract reads return `0x`); on production Fuji, failing over to PublicNode is the intended behaviour.
- **Result:** **PASS**

## (b) Bogus `GEMINI_API_KEY` with `AUDIT_MOCK=0` → cached scorecard, nothing on-chain

- **Setup & action:** Recorded `getEscrow(1)` via `cast call` (`auditCount = 0`). Started `next dev` with `AUDIT_MOCK=0`, `GEMINI_API_KEY=bogus-invalid-key-drill-b`, `GEMINI_MODEL=gemini-3.5-flash`. Opened Freelancer tab in Playwright on `http://localhost:3000`, selected Escrow `#1` and `PR #1`, and clicked `Submit for AI audit`.
- **Initial failure:** `/api/audit` returned HTTP `502` with Google's JSON payload `{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT",..."reason":"API_KEY_INVALID"...}}`. Because `AUDITOR_DOWN` in `web/app/components/EscrowFlow.tsx` only matched `429|503|AUDITOR_TIMEOUT|RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|quota|HTTP 50[0-9]`, the UI showed the raw JSON error instead of falling back to the cached scorecard.
- **Fix (Rule 5 — bug proved by drill):** Expanded `AUDITOR_DOWN` in `web/app/components/EscrowFlow.tsx` to also match Gemini auth/key/API errors (`API_KEY_INVALID`, `API key`, `PERMISSION_DENIED`, `generativelanguage`, `"code": 400|401|403|429|50[0-9]`) while keeping GitHub/URL input validation errors visible.
- **Re-test:** Re-ran the exact UI flow. The UI displayed `"Cached result from Nov 28, 01:01 AM — the live auditor didn’t answer in time, so nothing was written on-chain and the funds are unchanged."` with the real Gemini snapshot (`PASS`, `score 100/100`), no Snowtrace verdict link, and `cast call ... getEscrow(1)` confirmed the on-chain struct and `auditCount = 0` were identical before and after.
- **Result:** **PASS**

## (c) Cancelled Face ID (`isUserVerified: false`) → escrow unchanged

- **Setup & action:** Enrolled a virtual WebAuthn authenticator (`isUserVerified: true`), funded `$5,000` escrow `#16`, and audited `PR #1` (`AuditPassed`). Captured `getEscrow(16)` via `cast call`. Switched the authenticator to `isUserVerified: false` via CDP `WebAuthn.setUserVerified` and clicked `Release payment with Face ID`.
- **Observed:** The browser WebAuthn prompt rejected with `The operation either timed out or was not allowed`, the UI displayed the error inline inside the ledger row without relaying any tx, and `cast call ... getEscrow(16)` confirmed the on-chain struct was byte-for-byte unchanged.
- **Result:** **PASS**

## (d) Empty yield reserve → release succeeds with zero yield

- **Setup & action:** Started an isolated `anvil --chain-id 43113 --port 8546`, deployed `MockUSDC` and `PactFlowEscrow` via `ENV_FILE=/tmp/drill-d.env SKIP_VERIFY=1 bash contracts/script/fuji.sh deploy` without running `reserve` (`yieldReserve == 0`). Created a `$5,000` escrow, warped 14 days via `evm_increaseTime`, confirmed `accruedYield == 0`, recorded audit `PASS`, and called `releaseWithPasskey` with a P-256 WebAuthn signature.
- **Observed:** Release succeeded (`status == 3` `Released`), emitting `EscrowReleased` with `freelancerNet = 4962000000` (`$4,962.00`), `protocolFee = 37500000` (`$37.50`), `auditFees = 500000` (`$0.50`), `yieldCut = 0`, `clientRebate = 0`.
- **Result:** **PASS**

## (e) Two escrows created at the same time → both succeed

- **Setup & action:** Fired two concurrent `POST /api/escrow/create` requests (`$5,000` and `$200`) via `Promise.all` against `http://localhost:3000`.
- **Initial failure:** Both HTTP responses returned `200` with `escrowId: "15"`, but `nextEscrowId` only moved `14 -> 15`: Request 2 (`$200`) overwrote the ERC-20 `approve` allowance down from `5000` to `200` before Request 1 (`$5,000`) executed, causing Request 1's `createEscrow` (`0xe0b11bde7870e0dfca429ec78d3065929ed20bdd16aa0914a6ebb7a88f40181a`) to revert on-chain (`status: 0x0`) while `go()` in `web/app/api/escrow/create/route.ts` ignored `rc.status` and returned the pre-mine `simulateContract` ID.
- **Fix (Rule 5 — bug proved by drill):** Updated `web/app/api/escrow/create/route.ts` to (1) serialize tx sequences via an in-process mutex (`withTxLock`), (2) check `allowance` and approve `maxUint256` only when needed so concurrent calls cannot shrink allowance, (3) throw if `rc.status !== 'success'`, and (4) decode the actual `EscrowFunded` event log from `rc.logs` for the returned `escrowId`.
- **Re-test:** Fired two concurrent `POST /api/escrow/create` requests (`$5,000` and `$200`). `nextEscrowId` moved `16 -> 18`, both receipts had `status: true`, and responses returned `200` with distinct IDs `"17"` (`0x0fc66d075735254750ccf33803120c777068e5c132740e2bb4083eb619783ad3`) and `"18"` (`0xf5f4f2aebc0afadae7f46dc4145e9e0d23571e8a2d1d9269c898dad938956e5d`).
- **Result:** **PASS**

#!/usr/bin/env bash
# Phase 4 — Fuji deployment, verification, yield reserve, smoke test and pre-seed.
# Run from the repo root:  bash contracts/script/fuji.sh <deploy|reserve|smoke|preseed|status>
# Keys and addresses are read from web/.env.local (git-ignored). Nothing secret is printed.
set -euo pipefail
ENV_FILE=${ENV_FILE:-web/.env.local}
set -a; . "$ENV_FILE"; set +a
FUJI=${FUJI_RPC_PRIMARY:-https://api.avax-test.network/ext/bc/C/rpc}
VERIFIER=https://api.routescan.io/v2/network/testnet/evm/43113/etherscan
CIRCLE_USDC=0x5425890298aed601595a70AB815c96711a31Bc65
SPEC_HASH=$(cast keccak "$(cat docs/demo-spec.md)")
setenv() { # setenv NAME VALUE → writes/replaces NAME=VALUE in web/.env.local
  if grep -q "^$1=" "$ENV_FILE"; then sed -i.bak "s|^$1=.*|$1=$2|" "$ENV_FILE" && rm -f "$ENV_FILE.bak"; else echo "$1=$2" >> "$ENV_FILE"; fi
}
tx() {
  local j; j=$(cast send "$@" --rpc-url "$FUJI" --json)
  echo "  tx https://testnet.snowtrace.io/tx/$(jq -r .transactionHash <<<"$j")  gas $(cast to-dec "$(jq -r .gasUsed <<<"$j")")  status $(jq -r .status <<<"$j")"
}

case "${1:-}" in
deploy)
  cd contracts
  echo "Deploying tUSDC (MockUSDC)…"
  TUSDC=$(forge create src/MockUSDC.sol:MockUSDC --rpc-url "$FUJI" --private-key "$DEPLOYER_PRIVATE_KEY" --broadcast --json | jq -r .deployedTo)
  echo "  tUSDC  $TUSDC"
  echo "Deploying PactFlowEscrow (treasury, auditor, arbiter, [tUSDC, Circle USDC])…"
  ESCROW=$(forge create src/PactFlowEscrow.sol:PactFlowEscrow --rpc-url "$FUJI" --private-key "$DEPLOYER_PRIVATE_KEY" --broadcast --json \
    --constructor-args "$TREASURY_ADDRESS" "$AUDITOR_ADDRESS" "$ARBITER_ADDRESS" "[$TUSDC,$CIRCLE_USDC]" | jq -r .deployedTo)
  echo "  escrow $ESCROW"
  cd ..
  setenv NEXT_PUBLIC_TUSDC_ADDRESS "$TUSDC"; setenv NEXT_PUBLIC_ESCROW_ADDRESS "$ESCROW"
  cd contracts
  if [ -n "${SKIP_VERIFY:-}" ]; then exit 0; fi
  echo "Verifying on Routescan/Snowtrace…"
  forge verify-contract "$TUSDC" src/MockUSDC.sol:MockUSDC --chain-id 43113 --verifier-url "$VERIFIER" --etherscan-api-key verifyContract --watch
  forge verify-contract "$ESCROW" src/PactFlowEscrow.sol:PactFlowEscrow --chain-id 43113 --verifier-url "$VERIFIER" --etherscan-api-key verifyContract --watch \
    --constructor-args "$(cast abi-encode 'constructor(address,address,address,address[])' "$TREASURY_ADDRESS" "$AUDITOR_ADDRESS" "$ARBITER_ADDRESS" "[$TUSDC,$CIRCLE_USDC]")"
  ;;
reserve) # fund the yield reserve with $1,000 tUSDC from RELAYER
  tx "$NEXT_PUBLIC_TUSDC_ADDRESS" "faucet(address,uint256)" "$RELAYER_ADDRESS" 1000000000 --private-key "$RELAYER_PRIVATE_KEY"
  tx "$NEXT_PUBLIC_TUSDC_ADDRESS" "approve(address,uint256)" "$NEXT_PUBLIC_ESCROW_ADDRESS" 1000000000 --private-key "$RELAYER_PRIVATE_KEY"
  tx "$NEXT_PUBLIC_ESCROW_ADDRESS" "fundYieldReserve(address,uint256)" "$NEXT_PUBLIC_TUSDC_ADDRESS" 1000000000 --private-key "$RELAYER_PRIVATE_KEY"
  ;;
smoke|preseed) # smoke: $200 escrow, AI pass → auto-release (3-way split). preseed: $5,000 yield showcase escrow.
  AMOUNT=$([ "$1" = smoke ] && echo 200000000 || echo 5000000000)
  KX=$(cast keccak "pactflow-placeholder-passkey-x"); KY=$(cast keccak "pactflow-placeholder-passkey-y")
  DEADLINE=$(( $(date +%s) + 30*86400 ))
  tx "$NEXT_PUBLIC_TUSDC_ADDRESS" "faucet(address,uint256)" "$RELAYER_ADDRESS" "$AMOUNT" --private-key "$RELAYER_PRIVATE_KEY"
  tx "$NEXT_PUBLIC_TUSDC_ADDRESS" "approve(address,uint256)" "$NEXT_PUBLIC_ESCROW_ADDRESS" "$AMOUNT" --private-key "$RELAYER_PRIVATE_KEY"
  tx "$NEXT_PUBLIC_ESCROW_ADDRESS" "createEscrow(address,address,address,uint128,bytes32,bytes32,bytes32,uint64,bool)" \
    "$DEMO_FREELANCER_ADDRESS" "$DEMO_CLIENT_REFUND_ADDRESS" "$NEXT_PUBLIC_TUSDC_ADDRESS" "$AMOUNT" "$SPEC_HASH" "$KX" "$KY" "$DEADLINE" true \
    --private-key "$RELAYER_PRIVATE_KEY"
  ID=$(cast call "$NEXT_PUBLIC_ESCROW_ADDRESS" "nextEscrowId()(uint256)" --rpc-url "$FUJI")
  echo "  escrow id $ID"
  if [ "$1" = preseed ]; then setenv NEXT_PUBLIC_PRESEED_ESCROW_ID "$ID"; exit 0; fi
  echo "AI auditor records PASS → auto-release (expect \$198.00 freelancer, \$1.50 treasury, \$0.50 auditor):"
  tx "$NEXT_PUBLIC_ESCROW_ADDRESS" "recordAudit(uint256,bool,bytes32,bytes32)" "$ID" true "$(cast keccak a)" "$(cast keccak b)" --private-key "$AUDITOR_PRIVATE_KEY"
  ;;
status)
  for n in DEPLOYER RELAYER AUDITOR ARBITER; do a=${n}_ADDRESS; printf "%-9s %s %s AVAX\n" "$n" "${!a}" "$(cast balance "${!a}" --ether --rpc-url "$FUJI")"; done
  if [ -n "${NEXT_PUBLIC_ESCROW_ADDRESS:-}" ]; then
    E=$NEXT_PUBLIC_ESCROW_ADDRESS
    echo "escrow $E · tUSDC $NEXT_PUBLIC_TUSDC_ADDRESS"
    echo "nextEscrowId         $(cast call "$E" 'nextEscrowId()(uint256)' --rpc-url "$FUJI")"
    echo "totalProtocolRevenue $(cast call "$E" 'totalProtocolRevenue()(uint256)' --rpc-url "$FUJI")"
    echo "yieldReserve         $(cast call "$E" 'yieldReserve(address)(uint256)' "$NEXT_PUBLIC_TUSDC_ADDRESS" --rpc-url "$FUJI")"
    [ -n "${NEXT_PUBLIC_PRESEED_ESCROW_ID:-}" ] && echo "preseed accruedYield $(cast call "$E" 'accruedYield(uint256)(uint256)' "$NEXT_PUBLIC_PRESEED_ESCROW_ID" --rpc-url "$FUJI")"
  fi
  ;;
*) echo "usage: bash contracts/script/fuji.sh <deploy|reserve|smoke|preseed|status>"; exit 1 ;;
esac

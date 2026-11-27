// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @notice Testnet-only USDC stand-in (6 decimals, EIP-2612 permit) with a capped public faucet,
///         so judges can run unlimited $5,000 demo escrows without draining Circle's 10-20 USDC faucet.
contract MockUSDC is ERC20, ERC20Permit {
    uint256 public constant FAUCET_CAP = 10_000 * 1e6;

    constructor() ERC20("PactFlow Test USDC", "tUSDC") ERC20Permit("PactFlow Test USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function faucet(address to, uint256 amount) external {
        require(amount <= FAUCET_CAP, "cap");
        _mint(to, amount);
    }
}

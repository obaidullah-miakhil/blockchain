// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {WebAuthn} from "@openzeppelin/contracts/utils/cryptography/WebAuthn.sol";

/// @title PactFlowEscrow
/// @notice AI-verified milestone escrow for cross-border freelance & IT-export contracts on Avalanche.
///         Revenue: 0.75% release fee + per-audit fee (paid to the AI auditor) + 20% of escrow float yield.
///         The CLIENT is a WebAuthn passkey (secp256r1, verified via ACP-204 at 0x0100 through OpenZeppelin),
///         so clients approve, dispute or refund with Face ID / Touch ID and never need a wallet or gas.
contract PactFlowEscrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status { None, Funded, AuditPassed, Released, Disputed, Refunded, Resolved }

    struct Escrow {
        address freelancer;        // payout address
        address refundTo;          // client's refund / yield-rebate address
        IERC20  token;             // 6-decimal USDC (Circle Fuji USDC or MockUSDC)
        uint128 principal;
        uint64  createdAt;
        uint64  deadline;          // after this, an un-passed escrow can be refunded by the client
        uint8   auditCount;
        bool    yieldOn;           // false = "Shariah mode": no yield accrual
        Status  status;
        bytes32 specSha256;        // hash of the agreed milestone spec
        bytes32 deliverableSha256; // hash of the PR/diff the AI audited
        bytes32 clientKeyX;
        bytes32 clientKeyY;
    }

    // ── Economics (all token amounts in 6-decimal USDC units) ──
    uint256 public constant FEE_BPS          = 75;          // 0.75% protocol release fee
    uint256 public constant YIELD_CUT_BPS    = 2_000;       // protocol keeps 20% of float yield
    uint256 public constant YIELD_APR_BPS    = 450;         // 4.5% APR reference yield source
    uint256 public constant AUDIT_FEE        = 500_000;     // $0.50 per AI audit
    uint256 public constant MAX_AUDITS       = 5;
    uint256 public constant MIN_PRINCIPAL    = 10_000_000;  // $10
    uint256 public constant BIOMETRIC_THRESHOLD = 1_000_000_000; // ≥ $1,000 needs client Face ID even after AI pass
    uint256 private constant BPS = 10_000;

    address public immutable treasury;
    address public immutable auditor;   // AI auditor agent key (Gemini backend)
    address public immutable arbiter;   // resolves disputes only

    uint256 public nextEscrowId;
    uint256 public totalGmvSettled;
    uint256 public totalProtocolRevenue; // fees + yield cut (excludes audit fees, which pay the AI auditor)
    uint256 public totalAuditFees;

    mapping(uint256 => Escrow) public escrows;
    mapping(address => bool) public allowedToken;
    mapping(address => uint256) public yieldReserve; // funded yield source per token (testnet stand-in for an ERC-4626 T-bill vault)

    event EscrowFunded(uint256 indexed id, address indexed freelancer, uint256 principal, bytes32 specSha256, bool biometricRequired);
    event AuditRecorded(uint256 indexed id, bool passed, bytes32 deliverableSha256, bytes32 reportSha256, uint8 auditCount);
    event EscrowReleased(uint256 indexed id, uint256 freelancerNet, uint256 protocolFee, uint256 auditFees, uint256 yieldCut, uint256 clientRebate);
    event EscrowDisputed(uint256 indexed id);
    event EscrowRefunded(uint256 indexed id, uint256 refund, uint256 auditFees);
    event DisputeResolved(uint256 indexed id, uint256 freelancerShareBps);
    event YieldReserveFunded(address indexed token, uint256 amount);

    error InvalidParams();
    error InvalidState();
    error NotAuditor();
    error NotArbiter();
    error BiometricVerificationFailed();
    error DeadlineNotReached();
    error TooManyAudits();

    constructor(address _treasury, address _auditor, address _arbiter, address[] memory tokens) {
        treasury = _treasury;
        auditor = _auditor;
        arbiter = _arbiter;
        for (uint256 i; i < tokens.length; ++i) allowedToken[tokens[i]] = true;
    }

    // ───────────────────────────── Funding ─────────────────────────────

    function createEscrow(
        address freelancer,
        address refundTo,
        address token,
        uint128 principal,
        bytes32 specSha256,
        bytes32 clientKeyX,
        bytes32 clientKeyY,
        uint64 deadline,
        bool yieldOn
    ) external nonReentrant returns (uint256 id) {
        if (freelancer == address(0) || refundTo == address(0) || !allowedToken[token]) revert InvalidParams();
        if (principal < MIN_PRINCIPAL || deadline <= block.timestamp) revert InvalidParams();

        IERC20(token).safeTransferFrom(msg.sender, address(this), principal);
        id = ++nextEscrowId;
        escrows[id] = Escrow({
            freelancer: freelancer, refundTo: refundTo, token: IERC20(token), principal: principal,
            createdAt: uint64(block.timestamp), deadline: deadline, auditCount: 0, yieldOn: yieldOn,
            status: Status.Funded, specSha256: specSha256, deliverableSha256: bytes32(0),
            clientKeyX: clientKeyX, clientKeyY: clientKeyY
        });
        emit EscrowFunded(id, freelancer, principal, specSha256, principal >= BIOMETRIC_THRESHOLD);
    }

    function fundYieldReserve(address token, uint256 amount) external {
        if (!allowedToken[token]) revert InvalidParams();
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        yieldReserve[token] += amount;
        emit YieldReserveFunded(token, amount);
    }

    // ───────────────────────────── AI audit ─────────────────────────────

    /// @notice The Gemini auditor records its verdict. Pass + below threshold → instant release.
    ///         Fail → escrow stays Funded so the freelancer can fix and resubmit.
    function recordAudit(uint256 id, bool passed, bytes32 deliverableSha256, bytes32 reportSha256) external nonReentrant {
        if (msg.sender != auditor) revert NotAuditor();
        Escrow storage e = escrows[id];
        if (e.status != Status.Funded) revert InvalidState();
        if (e.auditCount >= MAX_AUDITS) revert TooManyAudits();
        e.auditCount += 1;
        emit AuditRecorded(id, passed, deliverableSha256, reportSha256, e.auditCount);
        if (!passed) return;

        e.deliverableSha256 = deliverableSha256;
        e.status = Status.AuditPassed;
        if (e.principal < BIOMETRIC_THRESHOLD) _release(id, e);
    }

    // ─────────────────────────── Client passkey ───────────────────────────
    // Anyone may relay these: the WebAuthn signature is the authorisation and each
    // challenge binds (contract, chainId, escrowId, action, payout, amount, deliverable).

    function releaseChallenge(uint256 id) public view returns (bytes32) {
        Escrow storage e = escrows[id];
        return keccak256(abi.encode("PACTFLOW_RELEASE", address(this), block.chainid, id, e.freelancer, e.principal, e.deliverableSha256));
    }

    function disputeChallenge(uint256 id) public view returns (bytes32) {
        return keccak256(abi.encode("PACTFLOW_DISPUTE", address(this), block.chainid, id));
    }

    function refundChallenge(uint256 id) public view returns (bytes32) {
        Escrow storage e = escrows[id];
        return keccak256(abi.encode("PACTFLOW_REFUND", address(this), block.chainid, id, e.refundTo));
    }

    /// @notice Client releases payment with Face ID / Touch ID (after AI pass, or early at their own discretion).
    function releaseWithPasskey(uint256 id, WebAuthn.WebAuthnAuth calldata auth) external nonReentrant {
        Escrow storage e = escrows[id];
        if (e.status != Status.AuditPassed && e.status != Status.Funded) revert InvalidState();
        _requireClient(e, releaseChallenge(id), auth);
        _release(id, e);
    }

    function disputeWithPasskey(uint256 id, WebAuthn.WebAuthnAuth calldata auth) external {
        Escrow storage e = escrows[id];
        if (e.status != Status.AuditPassed && e.status != Status.Funded) revert InvalidState();
        _requireClient(e, disputeChallenge(id), auth);
        e.status = Status.Disputed;
        emit EscrowDisputed(id);
    }

    /// @notice After the deadline, an escrow that never passed audit can be refunded (minus audit fees already incurred).
    function refundWithPasskey(uint256 id, WebAuthn.WebAuthnAuth calldata auth) external nonReentrant {
        Escrow storage e = escrows[id];
        if (e.status != Status.Funded) revert InvalidState();
        if (block.timestamp < e.deadline) revert DeadlineNotReached();
        _requireClient(e, refundChallenge(id), auth);
        e.status = Status.Refunded;
        uint256 audits = _auditFees(e);
        uint256 refund = e.principal - audits;
        totalAuditFees += audits;
        if (audits > 0) e.token.safeTransfer(auditor, audits);
        e.token.safeTransfer(e.refundTo, refund);
        emit EscrowRefunded(id, refund, audits);
    }

    // ─────────────────────────── Arbitration ───────────────────────────

    /// @notice Arbiter can only split a DISPUTED escrow between freelancer and client; it can never redirect funds elsewhere.
    function resolveDispute(uint256 id, uint256 freelancerShareBps) external nonReentrant {
        if (msg.sender != arbiter) revert NotArbiter();
        Escrow storage e = escrows[id];
        if (e.status != Status.Disputed || freelancerShareBps > BPS) revert InvalidState();
        e.status = Status.Resolved;

        uint256 audits = _auditFees(e);
        uint256 pool = e.principal - audits;
        uint256 toFreelancerGross = (pool * freelancerShareBps) / BPS;
        uint256 fee = (toFreelancerGross * FEE_BPS) / BPS;   // fee only on what is actually paid out
        uint256 toClient = pool - toFreelancerGross;

        totalGmvSettled += toFreelancerGross;
        totalProtocolRevenue += fee;
        totalAuditFees += audits;
        if (audits > 0) e.token.safeTransfer(auditor, audits);
        if (fee > 0) e.token.safeTransfer(treasury, fee);
        if (toFreelancerGross > fee) e.token.safeTransfer(e.freelancer, toFreelancerGross - fee);
        if (toClient > 0) e.token.safeTransfer(e.refundTo, toClient);
        emit DisputeResolved(id, freelancerShareBps);
    }

    // ─────────────────────────────── Views ───────────────────────────────

    /// @notice What the freelancer receives on a single-audit release (for the savings calculator).
    function quote(uint256 principal) external pure returns (uint256 protocolFee, uint256 auditFee, uint256 freelancerNet) {
        protocolFee = (principal * FEE_BPS) / BPS;
        auditFee = AUDIT_FEE;
        freelancerNet = principal - protocolFee - auditFee;
    }

    function accruedYield(uint256 id) public view returns (uint256) {
        Escrow storage e = escrows[id];
        if (!e.yieldOn || (e.status != Status.Funded && e.status != Status.AuditPassed)) return 0;
        uint256 y = (uint256(e.principal) * YIELD_APR_BPS * (block.timestamp - e.createdAt)) / (365 days * BPS);
        uint256 reserve = yieldReserve[address(e.token)];
        return y > reserve ? reserve : y;
    }

    function getEscrow(uint256 id) external view returns (Escrow memory) {
        return escrows[id];
    }

    // ───────────────────────────── Internals ─────────────────────────────

    function _release(uint256 id, Escrow storage e) internal {
        uint256 yieldAmt = accruedYield(id);
        e.status = Status.Released;

        uint256 fee = (uint256(e.principal) * FEE_BPS) / BPS;
        uint256 audits = _auditFees(e);
        uint256 net = e.principal - fee - audits;
        uint256 yieldCut = (yieldAmt * YIELD_CUT_BPS) / BPS;
        uint256 rebate = yieldAmt - yieldCut;
        if (yieldAmt > 0) yieldReserve[address(e.token)] -= yieldAmt;

        totalGmvSettled += e.principal;
        totalProtocolRevenue += fee + yieldCut;
        totalAuditFees += audits;

        e.token.safeTransfer(e.freelancer, net);
        if (audits > 0) e.token.safeTransfer(auditor, audits);
        e.token.safeTransfer(treasury, fee + yieldCut);
        if (rebate > 0) e.token.safeTransfer(e.refundTo, rebate);
        emit EscrowReleased(id, net, fee, audits, yieldCut, rebate);
    }

    function _auditFees(Escrow storage e) internal view returns (uint256) {
        uint256 a = uint256(e.auditCount) * AUDIT_FEE;
        return a > e.principal ? e.principal : a;
    }

    function _requireClient(Escrow storage e, bytes32 challenge, WebAuthn.WebAuthnAuth calldata auth) internal view {
        if (!WebAuthn.verify(abi.encodePacked(challenge), auth, e.clientKeyX, e.clientKeyY, true)) {
            revert BiometricVerificationFailed();
        }
    }
}

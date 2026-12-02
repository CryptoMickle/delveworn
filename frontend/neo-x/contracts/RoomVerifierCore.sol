// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import {RoomRules} from "./RoomRules.sol";

/// @notice Shared replay/settlement logic for isolated local and T4 benchmarks.
abstract contract RoomVerifierCore {
    uint32 public constant RULES_VERSION = 1;
    bytes32 public constant START_DOMAIN = keccak256("Delveworn.NeoX.RoomLab.Start.v1");
    address public immutable setupAuthority;

    struct Envelope {
        address account;
        uint256 chainId;
        address verifier;
        uint32 rulesVersion;
        uint64 runId;
        uint32 roomId;
        uint64 nonce;
        bytes32 startHash;
    }
    struct Room {
        bool initialized;
        bool settled;
        uint64 runId;
        uint32 roomId;
        uint64 nonce;
        uint32 seed;
        bytes32 startHash;
        RoomRules.Start start;
        RoomRules.State result;
        uint32 unlockedRoom;
    }
    mapping(address => Room) private rooms;
    event RoomSettled(address indexed account, uint64 indexed runId, uint32 roomId,
        bytes32 actionHash, uint32 outcome, uint32 unlockedRoom);
    error InvalidSetupAuthority();
    error NotSetupAuthority();
    error AlreadyInitialized();
    error UnknownRoom();
    error WrongAccount();
    error WrongDomain();
    error WrongVersion();
    error WrongRun();
    error WrongRoom();
    error WrongNonce();
    error WrongStart();
    error AlreadySettled();
    error UnfinishedRoom();
    error NoncanonicalCalldata();

    constructor(address authority) {
        if (authority == address(0)) revert InvalidSetupAuthority();
        setupAuthority = authority;
    }

    function initialize(address account, uint64 runId, uint32 seed, RoomRules.Start calldata start) external {
        if (msg.sender != setupAuthority) revert NotSetupAuthority();
        if (account == address(0) || runId == 0) revert RoomRules.InvalidStart();
        if (rooms[account].initialized) revert AlreadyInitialized();
        RoomRules.validate(start, seed);
        Room storage r = rooms[account];
        r.initialized = true;
        r.runId = runId;
        r.roomId = 1;
        r.seed = seed;
        r.start = start;
        r.startHash = keccak256(abi.encode(START_DOMAIN, block.chainid, address(this), account,
            RULES_VERSION, runId, uint32(1), uint64(0), seed, start));
    }

    function getRoom(address account) external view returns (Room memory) { return rooms[account]; }

    function preview(Envelope calldata e, bytes calldata actions) external view returns (RoomRules.State memory) {
        Room storage r = _boundRoom(e);
        return RoomRules.replay(r.start, r.seed, actions);
    }

    function submitRoom(Envelope calldata e, bytes calldata actions) external {
        // Eight static envelope words, bytes offset/length, then 32-byte padding.
        if (msg.data.length != 324 + ((actions.length + 31) & ~uint256(31))) revert NoncanonicalCalldata();
        if (e.account != msg.sender) revert WrongAccount();
        Room storage r = _boundRoom(e);
        RoomRules.State memory result = RoomRules.replay(r.start, r.seed, actions);
        if (result.outcome == 0) revert UnfinishedRoom();
        r.settled = true;
        r.nonce += 1;
        r.result = result;
        if (result.outcome == 1) r.unlockedRoom = r.roomId + 1;
        emit RoomSettled(e.account, r.runId, r.roomId, keccak256(actions), result.outcome, r.unlockedRoom);
    }

    function _boundRoom(Envelope calldata e) private view returns (Room storage r) {
        if (e.chainId != block.chainid || e.verifier != address(this)) revert WrongDomain();
        if (e.rulesVersion != RULES_VERSION) revert WrongVersion();
        r = rooms[e.account];
        if (!r.initialized) revert UnknownRoom();
        if (e.runId != r.runId) revert WrongRun();
        if (e.roomId != r.roomId) revert WrongRoom();
        if (e.startHash != r.startHash) revert WrongStart();
        if (r.settled) revert AlreadySettled();
        if (e.nonce != r.nonce) revert WrongNonce();
    }
}

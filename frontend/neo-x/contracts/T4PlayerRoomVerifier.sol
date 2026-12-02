// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {RoomVerifierCore} from "./RoomVerifierCore.sol";
import {RoomRules} from "./RoomRules.sol";

/// @notice One-room T4 test fixture. Fixed public seed; not production randomness.
/// @dev Each caller can register itself once. No external setup administrator.
contract T4PlayerRoomVerifier is RoomVerifierCore {
    error WrongChain();

    constructor() RoomVerifierCore(address(this)) {
        if (block.chainid != 12227332) revert WrongChain();
    }

    function register() external {
        if (block.chainid != 12227332) revert WrongChain();
        this.initialize(msg.sender, 1, 1, RoomRules.Start({
            hp: 100,
            maxHp: 100,
            monsterHp: 30,
            monsterDamage: 5,
            potions: 3,
            weapon: 0,
            armor: 0
        }));
    }
}

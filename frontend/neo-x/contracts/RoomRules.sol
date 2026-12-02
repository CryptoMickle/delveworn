// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice Local research rules, deliberately separate from the live game.
library RoomRules {
    uint256 internal constant MAX_ACTIONS = 40;
    struct Start {
        uint32 hp;
        uint32 maxHp;
        uint32 monsterHp;
        uint32 monsterDamage;
        uint32 potions;
        uint32 weapon;
        uint32 armor;
    }
    struct State {
        uint32 hp;
        uint32 monsterHp;
        uint32 potions;
        uint32 potionsUsed;
        uint32 rng;
        uint32 turns;
        uint32 outcome; // 0 fighting, 1 victory, 2 death
        uint32 gold;
    }
    error InvalidStart();
    error TooManyActions();
    error AfterTerminal();
    error UnknownAction();
    error NoPotions();
    error PotionLimit();
    error FullHealth();

    function validate(Start memory c, uint32 seed) internal pure {
        if (seed == 0 || c.maxHp == 0 || c.maxHp > 100 || c.hp == 0 || c.hp > c.maxHp
            || c.monsterHp == 0 || c.monsterHp > 1000 || c.monsterDamage == 0 || c.monsterDamage > 20
            || c.potions > 3 || c.weapon > 5 || c.armor > 5) revert InvalidStart();
    }

    function replay(Start memory c, uint32 seed, bytes calldata actions) internal pure returns (State memory s) {
        if (actions.length > MAX_ACTIONS) revert TooManyActions();
        validate(c, seed);
        s.hp = c.hp;
        s.monsterHp = c.monsterHp;
        s.potions = c.potions;
        s.rng = seed;
        for (uint256 i; i < actions.length; ++i) {
            if (s.outcome != 0) revert AfterTerminal();
            uint8 action = uint8(actions[i]);
            if (action < 1 || action > 3) revert UnknownAction();
            ++s.turns;
            if (action == 3) {
                if (s.potions == 0) revert NoPotions();
                if (s.potionsUsed >= 2) revert PotionLimit();
                if (s.hp >= c.maxHp) revert FullHealth();
                --s.potions;
                ++s.potionsUsed;
                uint32 incoming = (_reply(s, c) + 1) / 2;
                uint32 healed = s.hp + 25;
                s.hp = healed > incoming ? healed - incoming : 0;
                if (s.hp > c.maxHp) s.hp = c.maxHp;
            } else {
                uint32 base = 10 + 2 * c.weapon;
                uint32 damage;
                if (action == 1) {
                    damage = base - 2 + _roll(s, 5);
                    if (_roll(s, 100) < 15) damage *= 2;
                } else damage = _roll(s, 2 * base + 1);
                if (damage >= s.monsterHp) {
                    s.monsterHp = 0;
                    s.outcome = 1;
                    s.gold = 5;
                    continue;
                }
                s.monsterHp -= damage;
                uint32 incoming = _reply(s, c);
                s.hp = s.hp > incoming ? s.hp - incoming : 0;
            }
            if (s.hp == 0) s.outcome = 2;
        }
    }

    function _roll(State memory s, uint32 range) private pure returns (uint32) {
        uint32 x = s.rng;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        s.rng = x;
        return uint32((uint64(x) * uint64(range)) >> 32);
    }

    function _reply(State memory s, Start memory c) private pure returns (uint32) {
        uint32 raw = c.monsterDamage - 1 + _roll(s, 3);
        uint32 flat = raw <= c.armor ? 1 : raw - c.armor;
        uint32 half = (raw + 1) / 2;
        return flat > half ? flat : half;
    }
}

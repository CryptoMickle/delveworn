# T4 player fixture

The M1 app uses `T4PlayerRoomVerifier` on Neo X T4 (chain ID `12227332`). The constructor and registration check the chain ID. A game account registers itself once. The verifier is its own setup authority. Its inherited `RoomVerifierCore` and `RoomRules` replay an action log and record the result for one room. The stored value that unlocks room 2 marks progress in this fixture. Play ends after room 1.

The fixed public seed is 1. The start state is 100 HP and 100 maximum HP, 30 monster HP, 5 monster damage, three potions, weapon level 0 and armor level 0.

## Sources and deployment record

This directory includes the [wrapper](./T4PlayerRoomVerifier.sol), [verifier core](./RoomVerifierCore.sol), [room rules](./RoomRules.sol) and [compiled contract](./T4PlayerRoomVerifier.json). The compiled JSON contains the ABI, creation bytecode and deployed bytecode. The [T4 manifest](../config/manifest.json) records the contract address, expected runtime hash, source hash, compiler version and [original fixture deployment](https://xt4scan.ngd.network/tx/0x6a63abf625346e18f2cbdd0b640d80c64f4bddaba5b5425ab8fc2fdf305ddd88). This app reuses that deployment.

## Checks

Run `npm run test:neo-x` from the `frontend` directory. The automated tests cover the app’s client and relay with controlled inputs, including the ABI generated from the bundled Solidity sources. Deployment and real-wallet acceptance are separate from those tests. The one-room fixture uses an experimental permission design. Independent review and mainnet validation remain outstanding.

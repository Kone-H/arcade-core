# Changelog

## 1.0.0 - 2026-11-01

- First release: `move`, `spawn`, `canMove`, `hasMoves`, plus `scoreMove` and `hasWon`.

## 1.0.1 - 2026-11-04

- Fixed: `spawn` crashed with a `TypeError` when `rng` returned exactly `1`. It now picks the last empty cell instead.
- Renamed `ChangeLog.md` to `CHANGELOG.md` and added it to the published files.

## 1.0.2 - 2026-11-05

- Changed: `spawn` now places a `2` or a `4` with equal probability (50% each). Before this version it placed a `2` 90% of the time.

## 1.1.0 - 2026-12-01

- Added Battleship logic: `createRandomBoard`, `isValidShot`, `updateBoard`, `isGameComplete`, plus the helpers `sunkShips` and `boardForOpponent`, and the constants `BOARD_SIZE` and `FLEET`.
- The 2048 functions are unchanged.

## 1.1.1 - 2026-12-01

- Changed: `createRandomBoard` now draws the orientation, start column and start row for each ship and redraws any placement that leaves the board or overlaps another ship. In 1.1.0 it listed every legal placement and called `random()` once per ship, so the same scripted `random` gives a different board in 1.1.1.
- Changed: `createRandomBoard` throws an error if a ship cannot be placed after 1000 attempts, instead of looping forever on a broken `random`.

# @kone_h/arcade-core

Pure game logic for the arcade: 2048 and Battleship. No DOM, no Svelte, no browser APIs: it runs in plain Node.

## Install

```bash
npm install @kone_h/arcade-core
```

## 2048

### Usage

```js
import { move, canMove, spawn, hasMoves } from '@kone_h/arcade-core';

let board = [
  [2, 2, 2, 2],
  [0, 0, 0, 0],
  [0, 4, 0, 4],
  [0, 0, 0, 0],
];

if (canMove(board, 'left')) {
  board = move(board, 'left'); // [[4, 4, 0, 0], [0, 0, 0, 0], [8, 0, 0, 0], [0, 0, 0, 0]]
  board = spawn(board);        // adds a 2 or a 4 in a random empty cell
}

console.log(hasMoves(board)); // true
```

### API

A `Board` is a 4x4 `number[][]` (`board[row][col]`), with `0` for an empty cell.
A `Direction` is `'up' | 'down' | 'left' | 'right'`. No function changes its input.

| Function | Returns |
| :--- | :--- |
| `move(board, direction)` | A new board with every tile slid toward `direction`. Equal neighbours merge once each (`2 2 2 2` becomes `4 4`). |
| `spawn(board, rng = Math.random)` | A new board with a `2` (50%) or a `4` (50%) in a random empty cell. `rng` must return a number in `[0, 1)`. A full board comes back unchanged. |
| `canMove(board, direction)` | `true` if `move(board, direction)` would change the board. |
| `hasMoves(board)` | `true` if any direction would change the board, `false` when the game is over. |
| `scoreMove(board, direction)` | The points that move earns: the sum of every tile a merge creates. |
| `hasWon(board)` | `true` if any tile is 2048 or higher. |

## Battleship

### Usage

```js
import { createRandomBoard, isValidShot, updateBoard, isGameComplete, boardForOpponent } from '@kone_h/arcade-core';

let board = createRandomBoard(); // five ships placed at random, no shots yet

if (isValidShot(board, 3, 4)) {
  board = updateBoard(board, 3, 4); // records the shot at D5 as a hit or a miss
}

console.log(board.shots);             // [{ x: 3, y: 4, hit: false }]
console.log(isGameComplete(board));   // false
console.log(boardForOpponent(board)); // { shots: [...], sunkShips: [] }, no unsunk ships
```

### API

A `BattleshipBoard` is `{ ships, shots }` on a 10x10 grid. `x` is the column and `y` is the row, both `0`-`9`.
Each ship is `{ type, length, cells: [{ x, y }] }` and each shot is `{ x, y, hit }`. No function changes its input.

| Function | Returns |
| :--- | :--- |
| `createRandomBoard(random = Math.random)` | A new board with the five ships (carrier 5, battleship 4, cruiser 3, submarine 3, destroyer 2) placed horizontally or vertically, inside the board, without overlapping. `random` must return a number in `[0, 1)`. For each ship, every attempt draws the orientation (below `0.5` is horizontal), then the start column, then the start row; an attempt that leaves the board or overlaps another ship is drawn again. A scripted `random` therefore gives a known board. |
| `isValidShot(board, x, y)` | `true` if `x` and `y` are integers in `0`-`9` and that square has not been fired at. Also works on the output of `boardForOpponent`. |
| `updateBoard(board, x, y)` | A new board with the shot recorded as a hit or a miss. An invalid shot returns an unchanged copy. |
| `isGameComplete(board)` | `true` when every ship on the board has been sunk. |
| `sunkShips(board)` | The ships whose squares have all been hit. |
| `boardForOpponent(board)` | `{ shots, sunkShips }`: what the other player may see. Ships still afloat are left out. |

`BOARD_SIZE` (`10`) and `FLEET` (the five ship types and lengths) are exported too.

## License

MIT
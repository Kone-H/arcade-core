// @ts-check

/**
 * @typedef {{ x: number, y: number }} Cell
 * @typedef {{ type: string, length: number, cells: Cell[] }} Ship
 * @typedef {{ x: number, y: number, hit: boolean }} Shot
 * @typedef {{ ships: Ship[], shots: Shot[] }} BattleshipBoard
 * @typedef {{ shots: Shot[], sunkShips: Ship[] }} OpponentBoard
 */

/** Width and height of a Battleship board. */
export const BOARD_SIZE = 10;

/** The five ships every board gets, placed in this order. */
export const FLEET = Object.freeze([
  Object.freeze({ type: 'carrier', length: 5 }),
  Object.freeze({ type: 'battleship', length: 4 }),
  Object.freeze({ type: 'cruiser', length: 3 }),
  Object.freeze({ type: 'submarine', length: 3 }),
  Object.freeze({ type: 'destroyer', length: 2 }),
]);

/**
 * @param {unknown} value
 * @returns {value is number}
 */
function isCoordinate(value) {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) < BOARD_SIZE;
}

/**
 * @param {Cell} a
 * @param {Cell} b
 * @returns {boolean}
 */
function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

/**
 * @param {BattleshipBoard} board
 * @param {Ship} ship
 * @returns {boolean}
 */
function isSunk(board, ship) {
  return ship.cells.every((cell) => board.shots.some((shot) => shot.hit && sameCell(shot, cell)));
}

/**
 * Lists every legal placement of a ship of `length` that overlaps none of `taken`.
 * @param {number} length
 * @param {Set<string>} taken cells already used, as "x,y" keys
 * @returns {Cell[][]}
 */
function legalPlacements(length, taken) {
  /** @type {Cell[][]} */
  const placements = [];
  for (const horizontal of [true, false]) {
    const maxX = horizontal ? BOARD_SIZE - length : BOARD_SIZE - 1;
    const maxY = horizontal ? BOARD_SIZE - 1 : BOARD_SIZE - length;
    for (let y = 0; y <= maxY; y++) {
      for (let x = 0; x <= maxX; x++) {
        const cells = Array.from({ length }, (_, i) =>
          horizontal ? { x: x + i, y } : { x, y: y + i },
        );
        if (cells.every((cell) => !taken.has(`${cell.x},${cell.y}`))) {
          placements.push(cells);
        }
      }
    }
  }
  return placements;
}

/**
 * Returns a new board with all five ships placed at random, horizontally or vertically,
 * inside the board and without overlapping. Ships may touch. No shots yet.
 * `random` is called exactly once per ship, so a scripted `random` gives a known board.
 * @param {() => number} [random] returns a number in [0, 1), like Math.random
 * @returns {BattleshipBoard}
 */
export function createRandomBoard(random = Math.random) {
  /** @type {Set<string>} */
  const taken = new Set();
  /** @type {Ship[]} */
  const ships = [];

  for (const { type, length } of FLEET) {
    const placements = legalPlacements(length, taken);
    // Math.min keeps a random() that returns exactly 1 inside the list.
    const index = Math.min(Math.floor(random() * placements.length), placements.length - 1);
    const cells = placements[index];
    cells.forEach((cell) => taken.add(`${cell.x},${cell.y}`));
    ships.push({ type, length, cells });
  }

  return { ships, shots: [] };
}

/**
 * Returns true if (x, y) is on the board and has not been fired at yet.
 * @param {BattleshipBoard | OpponentBoard} board
 * @param {unknown} x column, 0-9
 * @param {unknown} y row, 0-9
 * @returns {boolean}
 */
export function isValidShot(board, x, y) {
  if (!isCoordinate(x) || !isCoordinate(y)) return false;
  return !board.shots.some((shot) => shot.x === x && shot.y === y);
}

/**
 * Returns a new board with a shot at (x, y) recorded as a hit or a miss.
 * An invalid shot (off the board or a repeat) returns an unchanged copy.
 * The input board is never changed.
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {BattleshipBoard}
 */
export function updateBoard(board, x, y) {
  const next = structuredClone(board);
  if (!isValidShot(board, x, y)) return next;
  const hit = board.ships.some((ship) => ship.cells.some((cell) => sameCell(cell, { x, y })));
  next.shots.push({ x, y, hit });
  return next;
}

/**
 * Returns true when every ship on the board has been sunk.
 * @param {BattleshipBoard} board
 * @returns {boolean}
 */
export function isGameComplete(board) {
  return board.ships.every((ship) => isSunk(board, ship));
}

/**
 * Returns copies of the ships whose cells have all been hit.
 * @param {BattleshipBoard} board
 * @returns {Ship[]}
 */
export function sunkShips(board) {
  return structuredClone(board.ships.filter((ship) => isSunk(board, ship)));
}

/**
 * Returns only what the opponent may know about this board:
 * the shots fired at it and the ships already sunk. Unsunk ships are left out.
 * @param {BattleshipBoard} board
 * @returns {OpponentBoard}
 */
export function boardForOpponent(board) {
  return { shots: structuredClone(board.shots), sunkShips: sunkShips(board) };
}

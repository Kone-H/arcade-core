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

/** Draws allowed per ship before giving up, so a broken `random` cannot loop forever. */
const MAX_ATTEMPTS = 1000;

/**
 * Turns one random() value into a board index from 0 to BOARD_SIZE - 1.
 * Math.min keeps a random() that returns exactly 1 on the board.
 * @param {() => number} random
 * @returns {number}
 */
function drawIndex(random) {
  return Math.min(Math.floor(random() * BOARD_SIZE), BOARD_SIZE - 1);
}

/**
 * Returns a new board with all five ships placed at random, horizontally or vertically,
 * inside the board and without overlapping. Ships may touch. No shots yet.
 * For each ship, in fleet order, every attempt calls `random` three times:
 * orientation (below 0.5 is horizontal), then the start column, then the start row.
 * An attempt that leaves the board or overlaps a placed ship is drawn again.
 * @param {() => number} [random] returns a number in [0, 1), like Math.random
 * @returns {BattleshipBoard}
 */
export function createRandomBoard(random = Math.random) {
  /** @type {Set<string>} */
  const taken = new Set();
  /** @type {Ship[]} */
  const ships = [];

  for (const { type, length } of FLEET) {
    /** @type {Cell[] | null} */
    let cells = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS && !cells; attempt++) {
      const horizontal = random() < 0.5;
      const x = drawIndex(random);
      const y = drawIndex(random);
      const candidate = Array.from({ length }, (_, i) =>
        horizontal ? { x: x + i, y } : { x, y: y + i },
      );
      const fits = candidate.every(
        (cell) => isCoordinate(cell.x) && isCoordinate(cell.y) && !taken.has(`${cell.x},${cell.y}`),
      );
      if (fits) cells = candidate;
    }
    if (!cells) {
      throw new Error(`Could not place the ${type} after ${MAX_ATTEMPTS} attempts; check random().`);
    }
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

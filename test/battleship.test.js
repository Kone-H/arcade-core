import { describe, it, expect } from 'vitest';
import {
  BOARD_SIZE,
  FLEET,
  createRandomBoard,
  isValidShot,
  updateBoard,
  isGameComplete,
  sunkShips,
  boardForOpponent,
} from '../src/index.js';

/** Builds a horizontal run of cells starting at (x, y). */
const row = (x, y, length) => Array.from({ length }, (_, i) => ({ x: x + i, y }));

/** A small fixed board: a destroyer at A1-B1 and a cruiser at A3-A5. */
const smallBoard = () => ({
  ships: [
    { type: 'destroyer', length: 2, cells: row(0, 0, 2) },
    { type: 'cruiser', length: 3, cells: [{ x: 0, y: 2 }, { x: 0, y: 3 }, { x: 0, y: 4 }] },
  ],
  shots: [],
});

/** Fires every (x, y) pair in order, returning the final board. */
const fireAll = (board, cells) => cells.reduce((b, { x, y }) => updateBoard(b, x, y), board);

describe('createRandomBoard', () => {
  it('places ships in a known spot when random always returns 0', () => {
    const board = createRandomBoard(() => 0);
    expect(board.shots).toEqual([]);
    expect(board.ships).toEqual([
      { type: 'carrier', length: 5, cells: row(0, 0, 5) },
      { type: 'battleship', length: 4, cells: row(5, 0, 4) },
      { type: 'cruiser', length: 3, cells: row(0, 1, 3) },
      { type: 'submarine', length: 3, cells: row(3, 1, 3) },
      { type: 'destroyer', length: 2, cells: row(6, 1, 2) },
    ]);
  });

  it('does not crash when random returns exactly 1', () => {
    expect(createRandomBoard(() => 1).ships).toHaveLength(5);
  });

  it('always builds a legal fleet', () => {
    for (let run = 0; run < 200; run++) {
      const board = createRandomBoard();
      expect(board.ships.map((ship) => ship.length)).toEqual(FLEET.map((ship) => ship.length));

      const keys = board.ships.flatMap((ship) => ship.cells.map(({ x, y }) => `${x},${y}`));
      expect(new Set(keys).size).toBe(17);

      for (const ship of board.ships) {
        expect(ship.cells).toHaveLength(ship.length);
        for (const { x, y } of ship.cells) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(BOARD_SIZE);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThan(BOARD_SIZE);
        }
        const sameRow = ship.cells.every((cell) => cell.y === ship.cells[0].y);
        const sameColumn = ship.cells.every((cell) => cell.x === ship.cells[0].x);
        expect(sameRow || sameColumn).toBe(true);
        const along = ship.cells.map((cell) => (sameRow ? cell.x : cell.y));
        along.forEach((value, i) => expect(value).toBe(along[0] + i));
      }
    }
  });
});

describe('isValidShot', () => {
  it('accepts an untouched square on the board', () => {
    expect(isValidShot(smallBoard(), 0, 0)).toBe(true);
    expect(isValidShot(smallBoard(), 9, 9)).toBe(true);
  });

  it('rejects a square that was already fired at', () => {
    const board = updateBoard(smallBoard(), 5, 5);
    expect(isValidShot(board, 5, 5)).toBe(false);
  });

  it.each([
    [-1, 0],
    [10, 0],
    [0, 10],
    [1.5, 0],
    ['1', 0],
    [Number.NaN, 0],
    [undefined, 0],
  ])('rejects x=%j, y=%j', (x, y) => {
    expect(isValidShot(smallBoard(), x, y)).toBe(false);
  });

  it('works on an opponent view, which has no ships', () => {
    const view = boardForOpponent(updateBoard(smallBoard(), 3, 3));
    expect(isValidShot(view, 3, 3)).toBe(false);
    expect(isValidShot(view, 4, 4)).toBe(true);
  });
});

describe('updateBoard', () => {
  it('records a hit on a ship square', () => {
    expect(updateBoard(smallBoard(), 1, 0).shots).toEqual([{ x: 1, y: 0, hit: true }]);
  });

  it('records a miss on water', () => {
    expect(updateBoard(smallBoard(), 5, 5).shots).toEqual([{ x: 5, y: 5, hit: false }]);
  });

  it('never changes its input', () => {
    const board = smallBoard();
    const before = structuredClone(board);
    const next = updateBoard(board, 0, 0);
    expect(board).toEqual(before);
    expect(next).not.toBe(board);
    expect(next.ships).not.toBe(board.ships);
  });

  it('ignores a repeat or off-board shot', () => {
    const once = updateBoard(smallBoard(), 0, 0);
    expect(updateBoard(once, 0, 0)).toEqual(once);
    expect(updateBoard(once, 10, 0)).toEqual(once);
  });
});

describe('isGameComplete', () => {
  const allCells = smallBoard().ships.flatMap((ship) => ship.cells);

  it('is false on a fresh board', () => {
    expect(isGameComplete(smallBoard())).toBe(false);
    expect(isGameComplete(createRandomBoard())).toBe(false);
  });

  it('is false while one ship square is left', () => {
    expect(isGameComplete(fireAll(smallBoard(), allCells.slice(0, -1)))).toBe(false);
  });

  it('is true when every ship is sunk', () => {
    expect(isGameComplete(fireAll(smallBoard(), allCells))).toBe(true);
  });

  it('is true for a full random fleet once all 17 squares are hit', () => {
    const board = createRandomBoard();
    const cells = board.ships.flatMap((ship) => ship.cells);
    expect(isGameComplete(fireAll(board, cells))).toBe(true);
  });
});

describe('sunkShips and boardForOpponent', () => {
  it('lists a ship only once all of its squares are hit', () => {
    const partly = fireAll(smallBoard(), [{ x: 0, y: 0 }]);
    expect(sunkShips(partly)).toEqual([]);
    const sunk = fireAll(partly, [{ x: 1, y: 0 }]);
    expect(sunkShips(sunk).map((ship) => ship.type)).toEqual(['destroyer']);
  });

  it('never reveals a square of a ship that is still afloat', () => {
    // destroyer sunk, cruiser hit once at A3
    const board = fireAll(smallBoard(), [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 2 },
      { x: 7, y: 7 },
    ]);
    const view = boardForOpponent(board);

    expect(view).not.toHaveProperty('ships');
    expect(view.sunkShips.map((ship) => ship.type)).toEqual(['destroyer']);

    const revealed = [...view.shots, ...view.sunkShips.flatMap((ship) => ship.cells)];
    for (const hidden of [{ x: 0, y: 3 }, { x: 0, y: 4 }]) {
      expect(revealed.some((cell) => cell.x === hidden.x && cell.y === hidden.y)).toBe(false);
    }
  });
});

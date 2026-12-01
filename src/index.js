// @ts-check

export { move, spawn, canMove, hasMoves, scoreMove, hasWon } from './rules.js';
export {
  BOARD_SIZE,
  FLEET,
  createRandomBoard,
  isValidShot,
  updateBoard,
  isGameComplete,
  sunkShips,
  boardForOpponent,
} from './battleship.js';

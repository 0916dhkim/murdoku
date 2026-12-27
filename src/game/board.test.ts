import { describe, expect, it } from 'vitest';
import { case01 } from './puzzles/case01';
import {
  createEmptyBoard,
  eraseCell,
  getCellState,
  getPlacements,
  getSolvedOutcome,
  removeCharacterPlacement,
  setCellEliminated,
  toggleCharacterNote,
  toggleCharacterPlacement,
  toggleTileMarkOrClearPlacement,
} from './board';

describe('board game logic', () => {
  it('places, moves, and toggles off a character while enforcing single placement per character', () => {
    let board = createEmptyBoard();

    const placed = toggleCharacterPlacement(case01, board, 0, 1, 'alice');
    expect(placed.changed).toBe(true);
    board = placed.board;
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 0, col: 1 } });

    // Moving alice clears previous tile
    const moved = toggleCharacterPlacement(case01, board, 1, 2, 'alice');
    expect(moved.changed).toBe(true);
    board = moved.board;
    expect(getCellState(board, 0, 1).placed).toBeNull();
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 1, col: 2 } });

    // Toggling the same tile removes alice
    const removed = toggleCharacterPlacement(case01, board, 1, 2, 'alice');
    expect(removed.changed).toBe(true);
    board = removed.board;
    expect(getPlacements(case01, board)).toEqual({});
  });

  it('rejects all mutations on blocked tiles', () => {
    const board = createEmptyBoard();
    // (0, 4) is blocked fountain
    expect(toggleCharacterPlacement(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(toggleCharacterNote(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(setCellEliminated(case01, board, 0, 4, true).changed).toBe(false);
    expect(toggleTileMarkOrClearPlacement(case01, board, 0, 4).changed).toBe(false);
    expect(eraseCell(case01, board, 0, 4).changed).toBe(false);
  });

  it('manages notes, eliminations, removal, and erase cleanly', () => {
    let board = createEmptyBoard();

    board = toggleCharacterNote(case01, board, 0, 0, 'alice').board;
    board = toggleCharacterNote(case01, board, 0, 0, 'bruno').board;
    expect(getCellState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    // Eliminating preserves underlying notes, and un-eliminating restores visibility
    board = setCellEliminated(case01, board, 0, 0, true).board;
    expect(getCellState(board, 0, 0).eliminated).toBe(true);
    expect(getCellState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    // Erasing wipes everything on the tile
    board = eraseCell(case01, board, 0, 0).board;
    expect(getCellState(board, 0, 0)).toEqual({
      placed: null,
      eliminated: false,
      notes: [],
    });

    // removeCharacterPlacement removes by character id
    board = toggleCharacterPlacement(case01, board, 1, 3, 'bruno').board;
    board = removeCharacterPlacement(board, 'bruno').board;
    expect(getPlacements(case01, board)).toEqual({});
  });

  it('resolves solved outcome only when all characters are placed validly', () => {
    let board = createEmptyBoard();

    for (const [charId, coord] of Object.entries(case01.solution.placements)) {
      expect(getSolvedOutcome(case01, board)).toBeNull();
      board = toggleCharacterPlacement(case01, board, coord.row, coord.col, charId).board;
    }

    const outcome = getSolvedOutcome(case01, board);
    expect(outcome).not.toBeNull();
    expect(outcome?.killer.id).toBe('dorian');
    expect(outcome?.victim.id).toBe('victor');
    expect(outcome?.room.id).toBe('dining');
  });
});

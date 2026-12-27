import { describe, expect, it } from 'vitest';
import { case01 } from './puzzles/case01';
import {
  createEmptyBoard,
  eraseCell,
  finalizeCharacterPlacement,
  getCellState,
  getPlacements,
  getSolvedOutcome,
  removeCharacterPlacement,
  setCellEliminated,
  submitBoard,
  tapGuestTile,
  toggleCharacterNote,
  toggleTileMarkOrClearPlacement,
} from './board';

describe('board game logic', () => {
  it('tapping toggles notes by default, un-finalizes the same guest, and protects other finalized guests', () => {
    let board = createEmptyBoard();

    // Tap empty tile -> adds note
    const noted = tapGuestTile(case01, board, 0, 1, 'alice');
    expect(noted.changed).toBe(true);
    board = noted.board;
    expect(getCellState(board, 0, 1).notes).toEqual(['alice']);
    expect(getCellState(board, 0, 1).placed).toBeNull();

    // Tap again -> removes note
    board = tapGuestTile(case01, board, 0, 1, 'alice').board;
    expect(getCellState(board, 0, 1).notes).toEqual([]);

    // Finalize alice on (0,1)
    board = finalizeCharacterPlacement(case01, board, 0, 1, 'alice').board;
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 0, col: 1 } });

    // Tapping with another guest does not overwrite alice
    const blockedTap = tapGuestTile(case01, board, 0, 1, 'bruno');
    expect(blockedTap.changed).toBe(false);
    expect(getCellState(blockedTap.board, 0, 1).placed).toBe('alice');

    // Tapping with alice un-finalizes alice
    const unplaced = tapGuestTile(case01, board, 0, 1, 'alice');
    expect(unplaced.changed).toBe(true);
    expect(getPlacements(case01, unplaced.board)).toEqual({});
  });

  it('finalizing enforces single placement per character and is idempotent on the same tile', () => {
    let board = createEmptyBoard();

    const first = finalizeCharacterPlacement(case01, board, 0, 1, 'alice');
    expect(first.changed).toBe(true);
    board = first.board;

    // Re-finalizing same guest on same tile is a no-op
    expect(finalizeCharacterPlacement(case01, board, 0, 1, 'alice').changed).toBe(false);

    // Moving alice clears previous tile
    const moved = finalizeCharacterPlacement(case01, board, 1, 2, 'alice');
    expect(moved.changed).toBe(true);
    board = moved.board;
    expect(getCellState(board, 0, 1).placed).toBeNull();
    expect(getPlacements(case01, board)).toEqual({ alice: { row: 1, col: 2 } });
  });

  it('rejects all mutations on blocked tiles', () => {
    const board = createEmptyBoard();
    // (0, 4) is blocked fountain
    expect(tapGuestTile(case01, board, 0, 4, 'alice').changed).toBe(false);
    expect(finalizeCharacterPlacement(case01, board, 0, 4, 'alice').changed).toBe(false);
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

    board = setCellEliminated(case01, board, 0, 0, true).board;
    expect(getCellState(board, 0, 0).eliminated).toBe(true);
    expect(getCellState(board, 0, 0).notes).toEqual(['alice', 'bruno']);

    board = eraseCell(case01, board, 0, 0).board;
    expect(getCellState(board, 0, 0)).toEqual({
      placed: null,
      eliminated: false,
      notes: [],
    });

    board = finalizeCharacterPlacement(case01, board, 1, 3, 'bruno').board;
    board = removeCharacterPlacement(board, 'bruno').board;
    expect(getPlacements(case01, board)).toEqual({});
  });

  it('evaluates submission states (incomplete, incorrect, and solved)', () => {
    let board = createEmptyBoard();

    // Incomplete board
    board = finalizeCharacterPlacement(case01, board, 0, 1, 'alice').board;
    expect(submitBoard(case01, board)).toEqual({
      status: 'incomplete',
      placedCount: 1,
      totalCount: 6,
    });

    // Place remaining 5 with 2 swapped (clara and dorian swapped -> wrong)
    board = finalizeCharacterPlacement(case01, board, 1, 3, 'bruno').board;
    board = finalizeCharacterPlacement(case01, board, 4, 5, 'clara').board;
    board = finalizeCharacterPlacement(case01, board, 3, 2, 'dorian').board;
    board = finalizeCharacterPlacement(case01, board, 5, 0, 'elena').board;
    board = finalizeCharacterPlacement(case01, board, 2, 4, 'victor').board;

    expect(submitBoard(case01, board)).toEqual({
      status: 'incorrect',
      hasRowColConflict: false,
      correctCount: 4,
      totalCount: 6,
    });

    // Fix clara and dorian -> solved
    board = finalizeCharacterPlacement(case01, board, 3, 2, 'clara').board;
    board = finalizeCharacterPlacement(case01, board, 4, 5, 'dorian').board;

    const solved = submitBoard(case01, board);
    expect(solved.status).toBe('solved');
    if (solved.status === 'solved') {
      expect(solved.outcome.killer.id).toBe('dorian');
      expect(solved.outcome.victim.id).toBe('victor');
      expect(solved.outcome.room.id).toBe('dining');
    }
    expect(getSolvedOutcome(case01, board)?.killer.id).toBe('dorian');
  });
});

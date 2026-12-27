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

  it('finalizing a tile crosses out all open unoccupied tiles in the same row and column', () => {
    let board = createEmptyBoard();
    // Add a note on (0,0) and finalize bruno on (0,3) first to verify notes are preserved and placed guests aren't overwritten
    board = toggleCharacterNote(case01, board, 0, 0, 'clara').board;
    board = finalizeCharacterPlacement(case01, board, 0, 3, 'bruno').board;

    // Now finalize alice at (0,1): row 0 has blocked (0,4) and bruno at (0,3); col 1 is all open (1,1..5,1)
    const res = finalizeCharacterPlacement(case01, board, 0, 1, 'alice');
    expect(res.changed).toBe(true);

    // Row 0 open tiles (0,0), (0,2), (0,5) are eliminated; (0,3) keeps bruno; (0,4) is blocked
    expect(getCellState(res.board, 0, 0).eliminated).toBe(true);
    expect(getCellState(res.board, 0, 0).notes).toEqual(['clara']);
    expect(getCellState(res.board, 0, 2).eliminated).toBe(true);
    expect(getCellState(res.board, 0, 3).placed).toBe('bruno');
    expect(getCellState(res.board, 0, 3).eliminated).toBe(false);
    expect(getCellState(res.board, 0, 4).eliminated).toBe(false);
    expect(getCellState(res.board, 0, 5).eliminated).toBe(true);

    // Col 1 open tiles (1,1)..(5,1) are newly eliminated and reported in autoEliminatedKeys
    for (let r = 1; r < case01.size; r++) {
      expect(getCellState(res.board, r, 1).eliminated).toBe(true);
      expect(res.autoEliminatedKeys).toContain(`${r},1`);
    }
    // (0,0) was already eliminated by bruno in row 0, so not re-reported as newly eliminated
    expect(res.autoEliminatedKeys).not.toContain('0,0');
    expect(res.autoEliminatedKeys).not.toContain('0,3');
    expect(res.autoEliminatedKeys).not.toContain('0,4');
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
